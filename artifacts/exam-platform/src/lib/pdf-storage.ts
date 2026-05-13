import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { storage } from './firebase';

export const MAX_FILE_SIZE_MB = 50;
export const ALLOWED_TYPES = ['application/pdf'];

export interface PdfMetadata {
  fileSizeKb: number;
  pageCount?: number;
  fileName: string;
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
export async function extractPdfMetadata(file: File): Promise<PdfMetadata> {
  const fileSizeKb = Math.round(file.size / 1024);
  let pageCount: number | undefined;

  try {
    // Read first 32 KB of the PDF to find /Count <n> (DocumentCatalog page tree)
    const slice = file.slice(0, 32 * 1024);
    const buffer = await slice.arrayBuffer();
    const text = new TextDecoder('latin1').decode(buffer);
    // Match all /Count <N> entries and take the largest one
    const matches = [...text.matchAll(/\/Count\s+(\d+)/g)];
    if (matches.length > 0) {
      const counts = matches.map(m => parseInt(m[1], 10));
      pageCount = Math.max(...counts);
    }
  } catch {
    // Non-critical — pageCount stays undefined
  }

  return { fileSizeKb, pageCount, fileName: file.name };
}

/**
 * Upload a PDF to Firebase Storage under pdfs/<noteId>/<filename>.
 * Calls onProgress during upload. Resolves to the public download URL.
 */
export function uploadPdf(
  file: File,
  storagePath: string,
  onProgress: (p: UploadProgress) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const storageRef = ref(storage, storagePath);
    const task = uploadBytesResumable(storageRef, file, {
      contentType: 'application/pdf',
      customMetadata: { originalName: file.name },
    });

    task.on(
      'state_changed',
      snap => {
        const percent = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
        onProgress({
          percent,
          bytesTransferred: snap.bytesTransferred,
          totalBytes: snap.totalBytes,
          state: snap.state as UploadProgress['state'],
        });
      },
      err => reject(err),
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        resolve(url);
      },
    );
  });
}

/**
 * Delete a file from Firebase Storage given its download URL.
 * Silently succeeds if the file doesn't exist.
 */
export async function deletePdfByUrl(downloadUrl: string): Promise<void> {
  try {
    // Extract the path from the URL — works for both gs:// and https:// URLs
    const url = new URL(downloadUrl);
    // Firebase Storage download URLs contain the path after /o/
    const encoded = url.pathname.split('/o/')[1];
    if (!encoded) return;
    const path = decodeURIComponent(encoded.split('?')[0]);
    const storageRef = ref(storage, path);
    await deleteObject(storageRef);
  } catch (err: unknown) {
    // Ignore "object-not-found" errors
    if ((err as { code?: string })?.code === 'storage/object-not-found') return;
    throw err;
  }
}

/**
 * Build the canonical storage path for a note's PDF.
 */
export function buildStoragePath(noteId: string, fileName: string): string {
  // Sanitize the filename
  const safe = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `pdfs/${noteId}/${safe}`;
}
