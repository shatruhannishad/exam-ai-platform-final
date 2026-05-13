import { useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Upload,
  FileText,
  X,
  Eye,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Cloud,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  validatePdfFile,
  extractPdfMetadata,
  uploadToCloudinary,
  deleteFromCloudinary,
  extractPublicIdFromUrl,
  type PdfMetadata,
  type UploadProgress,
} from '@/lib/cloudinary-storage';
import { randomUUID } from '@/lib/uuid';

export interface PdfUploaderProps {
  noteId?: string;
  currentUrl?: string | null;
  onUploaded: (url: string, meta: PdfMetadata) => void;
  onDeleted?: () => void;
  disabled?: boolean;
}

type UploadState = 'idle' | 'uploading' | 'done' | 'error';

export default function PdfUploader({
  noteId,
  currentUrl,
  onUploaded,
  onDeleted,
  disabled,
}: PdfUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>(currentUrl ? 'done' : 'idle');
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Active URL and publicId (needed for deletion)
  const [activeUrl, setActiveUrl] = useState<string | null>(currentUrl ?? null);
  const [activePublicId, setActivePublicId] = useState<string | null>(
    currentUrl ? (extractPublicIdFromUrl(currentUrl) ?? null) : null,
  );

  const processFile = useCallback(async (file: File) => {
    const validationError = validatePdfFile(file);
    if (validationError) {
      setError(validationError);
      setUploadState('error');
      return;
    }

    setError(null);
    setFileName(file.name);
    setUploadState('uploading');
    setProgress(null);

    const id = noteId ?? randomUUID();

    try {
      const { url, publicId } = await uploadToCloudinary(file, id, p => setProgress(p));
      const meta = await extractPdfMetadata(file, publicId);

      setActiveUrl(url);
      setActivePublicId(publicId);
      setUploadState('done');
      onUploaded(url, meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setUploadState('error');
    }
  }, [noteId, onUploaded]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      if (activePublicId) await deleteFromCloudinary(activePublicId);
    } catch {
      // Silently clear local state even if remote delete fails
    } finally {
      setActiveUrl(null);
      setActivePublicId(null);
      setUploadState('idle');
      setFileName(null);
      setProgress(null);
      setDeleting(false);
      onDeleted?.();
    }
  };

  const fmtBytes = (b: number) => {
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  };

  // ── DONE STATE ──────────────────────────────────────────────────────────
  if (uploadState === 'done' && activeUrl) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-3 p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5">
          <div className="h-9 w-9 rounded-lg bg-emerald-500/15 flex items-center justify-center shrink-0">
            <FileText className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{fileName ?? 'Uploaded PDF'}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <CheckCircle2 className="h-3 w-3 text-emerald-400" />
              <Cloud className="h-3 w-3 text-emerald-400" />
              <span className="text-[11px] text-emerald-400 font-semibold">Stored in Cloudinary</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
              onClick={() => setPreviewOpen(true)}
              title="Preview PDF"
            >
              <Eye className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              title="Replace file"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 text-destructive/70 hover:text-destructive"
              onClick={handleDelete}
              disabled={disabled || deleting}
              title="Remove file"
            >
              {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </div>
        <input ref={inputRef} type="file" accept="application/pdf" className="hidden" onChange={handleFileChange} />

        {/* PDF Preview Modal */}
        {previewOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="relative w-full max-w-4xl h-[85vh] bg-card rounded-2xl border border-border/50 overflow-hidden flex flex-col shadow-2xl">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border/30">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <span className="text-sm font-bold truncate">{fileName ?? 'Preview'}</span>
                  <Badge variant="outline" className="text-[10px]">PDF</Badge>
                </div>
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => setPreviewOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <iframe
                src={`${activeUrl}#toolbar=0`}
                className="flex-1 w-full border-0"
                title="PDF Preview"
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── UPLOADING STATE ──────────────────────────────────────────────────────
  if (uploadState === 'uploading') {
    return (
      <div className="p-4 rounded-xl border border-border/50 bg-muted/10 space-y-3">
        <div className="flex items-center gap-3">
          <Loader2 className="h-4 w-4 text-primary animate-spin shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{fileName}</p>
            <p className="text-xs text-muted-foreground">
              {progress
                ? `${fmtBytes(progress.bytesTransferred)} / ${fmtBytes(progress.totalBytes)}`
                : 'Getting upload signature…'}
            </p>
          </div>
          <span className="text-sm font-bold font-mono text-primary shrink-0">
            {progress?.percent ?? 0}%
          </span>
        </div>
        <Progress value={progress?.percent ?? 0} className="h-1.5" />
      </div>
    );
  }

  // ── IDLE / ERROR STATE ───────────────────────────────────────────────────
  return (
    <div className="space-y-2">
      <div
        className={cn(
          'relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer group',
          dragging
            ? 'border-primary bg-primary/8 scale-[1.01]'
            : uploadState === 'error'
            ? 'border-destructive/50 bg-destructive/5'
            : 'border-border/50 bg-muted/10 hover:border-primary/50 hover:bg-primary/5',
          disabled && 'pointer-events-none opacity-50',
        )}
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
          <div className={cn(
            'h-12 w-12 rounded-2xl flex items-center justify-center mb-3 transition-colors',
            uploadState === 'error' ? 'bg-destructive/10' : 'bg-primary/10 group-hover:bg-primary/15',
          )}>
            {uploadState === 'error'
              ? <AlertCircle className="h-6 w-6 text-destructive" />
              : <Upload className="h-6 w-6 text-primary" />
            }
          </div>
          <p className="text-sm font-bold mb-1">
            {dragging ? 'Drop PDF here' : 'Drag & drop PDF or click to browse'}
          </p>
          <p className="text-xs text-muted-foreground">PDF only · max 50 MB · stored in Cloudinary</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={handleFileChange}
          disabled={disabled}
        />
      </div>

      {uploadState === 'error' && error && (
        <div className="flex items-center gap-2 text-destructive text-xs font-semibold">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      )}
    </div>
  );
}
