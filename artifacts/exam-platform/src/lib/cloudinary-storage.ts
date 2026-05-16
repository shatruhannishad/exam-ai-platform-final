export const MAX_FILE_SIZE_MB = 50;
export const ALLOWED_TYPES = ['application/pdf'];

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string;

export interface PdfMetadata {
  fileSizeKb: number;
  pageCount?: number;
  fileName: string;
  publicId: string;
}

export interface UploadProgress {
  percent: number;
  bytesTransferred: number;
  totalBytes: number;
  state: 'running' | 'paused' | 'error' | 'success';
}

/**
 * Validate a file before uploading.
 * Returns an error string or null if valid.
 */
export function validatePdfFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `Only PDF files are accepted. Got: ${file.type || 'unknown type'}`;
  }
  const sizeMb = file.size / (1024 * 1024);
  if (sizeMb > MAX_FILE_SIZE_MB) {
    return `File too large: ${sizeMb.toFixed(1)} MB (max ${MAX_FILE_SIZE_MB} MB)`;
  }
  return null;
}

/**
 * Extract metadata from a PDF File object.
 * File size is always available; page count uses a best-effort
 * binary scan of the first 32 KB.
 */
export async function extractPdfMetadata(
  file: File,
  publicId: string,
): Promise<PdfMetadata> {
  const fileSizeKb = Math.round(file.size / 1024);
  let pageCount: number | undefined;

  try {
    const slice = file.slice(0, 32 * 1024);
    const buffer = await slice.arrayBuffer();
    const text = new TextDecoder('latin1').decode(buffer);
    const matches = [...text.matchAll(/\/Count\s+(\d+)/g)];
    if (matches.length > 0) {
      const counts = matches.map(m => parseInt(m[1], 10));
      pageCount = Math.max(...counts);
    }
  } catch {
    // Non-critical
  }

  return { fileSizeKb, pageCount, fileName: file.name, publicId };
}

interface UploadSignature {
  signature: string;
  timestamp: number;
  expiration: number;
  apiKey: string;
  cloudName: string;
  folder: string;
}

/**
 * Fetch a fresh signed upload ticket from the backend.
 * Always returns a brand-new signature — never cached.
 */
async function getUploadSignature(publicId: string): Promise<UploadSignature> {
  const resp = await fetch(
    `/api/admin/cloudinary-signature?public_id=${encodeURIComponent(publicId)}`,
  );
  if (!resp.ok) {
    const body = await resp.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? 'Failed to get upload signature');
  }
  return resp.json() as Promise<UploadSignature>;
}

/**
 * Build the canonical Cloudinary public_id for a note PDF.
 * Format: {noteId}-{sanitised_filename_without_ext}
 */
export function buildPublicId(noteId: string, fileName: string): string {
  const base = fileName.replace(/\.pdf$/i, '').replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${noteId}-${base}`;
}

/**
 * Extract the Cloudinary public_id from a raw upload URL.
 * URL shape: https://res.cloudinary.com/{cloud}/raw/upload/v{v}/{folder}/{id}.pdf
 */
export function extractPublicIdFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const segments = u.pathname.split('/');
    const uploadIdx = segments.indexOf('upload');
    if (uploadIdx === -1) return null;
    // Skip version segment (v<digits>)
    let rest = segments.slice(uploadIdx + 1);
    if (rest[0] && /^v\d+$/.test(rest[0])) rest = rest.slice(1);
    // public_id for raw files includes the .pdf extension
    return rest.join('/');
  } catch {
    return null;
  }
}

interface UploadError extends Error {
  status?: number;
}

/**
 * Fetch a fresh signature and immediately perform the Cloudinary upload.
 * The signature is fetched as the very last step before xhr.send() to
 * minimise the gap between timestamp generation and upload dispatch.
 * No explicit Content-Type header is set — the browser sets it with the boundary.
 */
async function performUpload(
  file: File,
  publicId: string,
  onProgress: (p: UploadProgress) => void,
): Promise<{ url: string; publicId: string }> {
  // Fetch a fresh signature immediately before building the form — maximally close to send()
  const sig = await getUploadSignature(publicId);

  return new Promise((resolve, reject) => {
    // Only include params that were signed by the server.
    // resource_type is NOT a signed param — it is the URL path segment (/raw/upload).
    // expiration explicitly tells Cloudinary when this upload authority expires.
    const uploadParams: Record<string, string> = {
      api_key: sig.apiKey,
      expiration: String(sig.expiration),
      folder: sig.folder,
      public_id: publicId,
      signature: sig.signature,
      timestamp: String(sig.timestamp),
    };

    const form = new FormData();
    form.append('file', file);
    Object.entries(uploadParams).forEach(([k, v]) => form.append(k, v));

    const xhr = new XMLHttpRequest();
    // resource_type goes in the URL path only — never as a form field
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/raw/upload`);
    // Do NOT set Content-Type — the browser must auto-set it with the multipart boundary

    xhr.upload.addEventListener('progress', e => {
      if (e.lengthComputable) {
        onProgress({
          percent: Math.round((e.loaded / e.total) * 100),
          bytesTransferred: e.loaded,
          totalBytes: e.total,
          state: 'running',
        });
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as { secure_url: string; public_id: string };
          onProgress({ percent: 100, bytesTransferred: file.size, totalBytes: file.size, state: 'success' });
          resolve({ url: data.secure_url, publicId: data.public_id });
        } catch {
          reject(new Error('Invalid Cloudinary response'));
        }
      } else {
        // Parse the structured Cloudinary error body: { error: { message: "..." } }
        let message = `Upload failed (${xhr.status})`;
        try {
          const body = JSON.parse(xhr.responseText) as { error?: { message?: string } };
          if (body.error?.message) message = body.error.message;
        } catch {
          // fallback to generic message
        }
        const err: UploadError = new Error(message);
        err.status = xhr.status;
        reject(err);
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Network error during upload')));
    xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));

    xhr.send(form);
  });
}

/**
 * Upload a PDF directly to Cloudinary using a server-signed request.
 * Progress is tracked via XMLHttpRequest.
 *
 * A fresh signature is fetched immediately before every upload attempt
 * (including retries), so stale timestamps are never reused.
 * On a 401 from Cloudinary, retries once with another brand-new signature.
 */
export async function uploadToCloudinary(
  file: File,
  noteId: string,
  onProgress: (p: UploadProgress) => void,
): Promise<{ url: string; publicId: string }> {
  const publicId = buildPublicId(noteId, file.name);

  try {
    return await performUpload(file, publicId, onProgress);
  } catch (firstErr: unknown) {
    const uploadErr = firstErr as UploadError;
    // On 401 (signature expired or rejected), retry once with a completely fresh signature
    if (uploadErr.status === 401) {
      try {
        return await performUpload(file, publicId, onProgress);
      } catch (retryErr: unknown) {
        const msg = retryErr instanceof Error ? retryErr.message : 'Upload failed after retry';
        throw new Error(`Signature expired — please retry (${msg})`);
      }
    }
    throw uploadErr;
  }
}

/**
 * Delete a file from Cloudinary given its public_id.
 * Calls the backend proxy so API_SECRET stays server-side.
 */
export async function deleteFromCloudinary(publicId: string): Promise<void> {
  const resp = await fetch('/api/admin/cloudinary-delete', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ publicId }),
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({})) as { error?: string };
    throw new Error(err.error ?? 'Delete failed');
  }
}
