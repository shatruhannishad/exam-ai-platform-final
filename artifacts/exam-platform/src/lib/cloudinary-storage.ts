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

export async function extractPdfMetadata(file: File, publicId: string): Promise<PdfMetadata> {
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
  } catch { /* non-critical */ }
  return { fileSizeKb, pageCount, fileName: file.name, publicId };
}

// Signed params returned by the server — must mirror signParams in admin.ts exactly:
// { folder, public_id, timestamp }  (sorted alphabetically = folder, public_id, timestamp)
interface UploadSignature {
  signature: string;
  timestamp: number;  // Unix seconds integer — no expiration field
  apiKey: string;
  cloudName: string;
  folder: string;
}

/**
 * Fetch a fresh signed upload ticket from the backend.
 * Never cached — always a new timestamp from the server.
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

export function buildPublicId(noteId: string, fileName: string): string {
  const base = fileName.replace(/\.pdf$/i, '').replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${noteId}-${base}`;
}

export function extractPublicIdFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const segments = u.pathname.split('/');
    const uploadIdx = segments.indexOf('upload');
    if (uploadIdx === -1) return null;
    let rest = segments.slice(uploadIdx + 1);
    if (rest[0] && /^v\d+$/.test(rest[0])) rest = rest.slice(1);
    return rest.join('/');
  } catch { return null; }
}

interface UploadError extends Error { status?: number; }

/**
 * Fetch a fresh signature and immediately perform the Cloudinary upload.
 *
 * Contract — FormData fields sent (must exactly match what the server signed):
 *   Signed:   folder, public_id, timestamp          (same 3 params, same values)
 *   Unsigned: file, api_key, signature              (excluded from Cloudinary hash)
 *
 * resource_type is the URL path segment (/raw/upload) — NEVER a form field.
 * No manual Content-Type header — browser sets multipart boundary automatically.
 */
async function performUpload(
  file: File,
  publicId: string,
  onProgress: (p: UploadProgress) => void,
): Promise<{ url: string; publicId: string }> {
  // Fetch fresh signature as the very last step before building FormData and sending
  const sig = await getUploadSignature(publicId);

  // Validate that the signature response contains the exact params we expect
  const signedPayload = {
    folder: sig.folder,
    public_id: publicId,
    timestamp: sig.timestamp,
  };

  // Reconstruct the string that was signed server-side for comparison logging
  const verifyString = Object.keys(signedPayload)
    .sort()
    .map(k => `${k}=${signedPayload[k as keyof typeof signedPayload]}`)
    .join('&');

  console.debug('[Cloudinary] server-signed string (no secret):', verifyString);
  console.debug('[Cloudinary] signature:', sig.signature, '| timestamp:', sig.timestamp);

  return new Promise((resolve, reject) => {
    // FormData fields that Cloudinary will include in its signature verification:
    //   folder, public_id, timestamp  (everything except file, api_key, signature)
    // These MUST exactly match signParams on the server — same keys, same values.
    const uploadParams: Record<string, string> = {
      api_key:    sig.apiKey,
      folder:     sig.folder,
      public_id:  publicId,
      signature:  sig.signature,
      timestamp:  String(sig.timestamp),  // Cloudinary expects string in FormData
    };

    console.debug('[Cloudinary] FormData fields (uploaded):', {
      folder:    uploadParams.folder,
      public_id: uploadParams.public_id,
      timestamp: uploadParams.timestamp,
      // api_key and signature logged separately for brevity
    });

    const form = new FormData();
    form.append('file', file);
    Object.entries(uploadParams).forEach(([k, v]) => form.append(k, v));

    const xhr = new XMLHttpRequest();
    // resource_type is the URL path only — never sent as a form field
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/raw/upload`);
    // Do NOT set Content-Type — browser must set it with the multipart boundary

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
        let message = `Upload failed (${xhr.status})`;
        try {
          const body = JSON.parse(xhr.responseText) as { error?: { message?: string } };
          if (body.error?.message) message = body.error.message;
        } catch { /* fallback */ }
        console.error('[Cloudinary] upload error:', xhr.status, message);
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
 * Upload a PDF to Cloudinary.
 * A fresh signature is fetched immediately before every attempt — stale timestamps
 * are never reused. On a 401, retries once with another brand-new signature.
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
    if (uploadErr.status === 401) {
      try {
        return await performUpload(file, publicId, onProgress);
      } catch (retryErr: unknown) {
        const msg = retryErr instanceof Error ? retryErr.message : 'Upload failed after retry';
        throw new Error(`Signature mismatch after retry — ${msg}`);
      }
    }
    throw uploadErr;
  }
}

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
