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

// Mirrors signParams in admin.ts exactly: { folder, public_id, timestamp }
interface UploadSignature {
  signature: string;
  timestamp: number;   // Unix seconds integer
  apiKey: string;
  cloudName: string;
  folder: string;
}

// Exactly the 5 fields sent in FormData (matches Cloudinary contract)
interface UploadFormParams {
  api_key: string;
  folder: string;
  public_id: string;
  signature: string;
  timestamp: string;  // string as sent over the wire
}

interface UploadError extends Error { status?: number; }

/**
 * Fetch a fresh signed upload ticket. Never cached.
 * Server signs: folder, public_id, timestamp (alphabetical order).
 */
async function fetchSignature(publicId: string): Promise<UploadSignature> {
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
 * Build the exact 5-field upload params from a fresh signature.
 * Signed fields:   folder, public_id, timestamp  (must match server signParams)
 * Unsigned fields: api_key, signature            (excluded from Cloudinary hash)
 * NO other fields — extra fields break signature verification.
 */
function buildFormParams(sig: UploadSignature, publicId: string): UploadFormParams {
  return {
    api_key:   sig.apiKey,
    folder:    sig.folder,           // signed
    public_id: publicId,             // signed — must equal what server received
    signature: sig.signature,        // unsigned (hash output)
    timestamp: String(sig.timestamp), // signed — integer as string on the wire
  };
}

/**
 * Reconstruct the string the server signed (for comparison logging).
 * Must equal: folder=X&public_id=Y&timestamp=Z  (sorted, no secret)
 */
function signedString(p: UploadFormParams): string {
  return [
    `folder=${p.folder}`,
    `public_id=${p.public_id}`,
    `timestamp=${p.timestamp}`,
  ].sort().join('&');
}

/**
 * Send a pre-built FormData payload to Cloudinary via XHR.
 * Appends exactly: file, api_key, folder, public_id, signature, timestamp.
 * No Content-Type header — browser sets multipart boundary automatically.
 */
function sendUpload(
  file: File,
  params: UploadFormParams,
  onProgress: (p: UploadProgress) => void,
): Promise<{ url: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    // Build FormData completely from scratch with exactly the 5 required fields
    const form = new FormData();
    form.append('file',       file);
    form.append('api_key',    params.api_key);
    form.append('folder',     params.folder);
    form.append('public_id',  params.public_id);
    form.append('signature',  params.signature);
    form.append('timestamp',  params.timestamp);

    const xhr = new XMLHttpRequest();
    // resource_type is the URL path segment — never a form field
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/raw/upload`);
    // No Content-Type header — browser auto-sets multipart/form-data with boundary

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
        } catch { /* fallback to generic */ }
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

/**
 * Upload a PDF to Cloudinary.
 *
 * Attempt 1:
 *   1. Fetch fresh signature (server generates timestamp right now)
 *   2. Build FormData from scratch with exactly 5 fields
 *   3. Send XHR
 *
 * On 401 → Attempt 2 (retry):
 *   1. Fetch a completely NEW signature (new timestamp, new hash)
 *   2. Build NEW FormData from scratch — zero reuse from attempt 1
 *   3. Send XHR
 *
 * Both attempts log the signed string and FormData payload for comparison.
 */
export async function uploadToCloudinary(
  file: File,
  noteId: string,
  onProgress: (p: UploadProgress) => void,
): Promise<{ url: string; publicId: string }> {
  const publicId = buildPublicId(noteId, file.name);

  // ── Attempt 1 ────────────────────────────────────────────────────────────
  const sig1 = await fetchSignature(publicId);
  const params1 = buildFormParams(sig1, publicId);
  console.debug('[Cloudinary] attempt 1 — signed string:', signedString(params1));
  console.debug('[Cloudinary] attempt 1 — timestamp:', params1.timestamp, '| public_id:', params1.public_id);

  try {
    return await sendUpload(file, params1, onProgress);
  } catch (firstErr: unknown) {
    const err1 = firstErr as UploadError;

    // Only retry on 401 (invalid/expired signature from Cloudinary)
    if (err1.status !== 401) throw err1;

    console.debug('[Cloudinary] attempt 1 failed with 401 —', err1.message);

    // ── Attempt 2 (retry) — completely independent, no data from attempt 1 ──
    const sig2 = await fetchSignature(publicId);       // fresh signature
    const params2 = buildFormParams(sig2, publicId);   // fresh FormData params

    console.debug('[Cloudinary] retry — signed string:', signedString(params2));
    console.debug('[Cloudinary] retry — timestamp:', params2.timestamp, '| public_id:', params2.public_id);
    console.debug('[Cloudinary] retry — fields sent:', Object.keys(params2).sort().join(', '));

    try {
      return await sendUpload(file, params2, onProgress);
    } catch (retryErr: unknown) {
      const msg = retryErr instanceof Error ? retryErr.message : 'Upload failed';
      console.error('[Cloudinary] retry also failed:', msg);
      throw new Error(`Upload failed — ${msg}`);
    }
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
