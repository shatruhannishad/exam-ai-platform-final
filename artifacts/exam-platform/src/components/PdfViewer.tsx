import { useState, useCallback, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Document, Page, pdfjs } from "react-pdf";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Bookmark,
  BookmarkCheck,
  X,
  FileText,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import {
  useGetNoteBookmarks,
  useAddNoteBookmark,
  useDeleteNoteBookmark,
  useUpsertNoteProgress,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

// Worker is resolved from pdfjs-dist pinned to exactly the same version
// react-pdf bundles (5.4.296), so there is no API/worker version mismatch.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

interface PdfViewerProps {
  noteId: string;
  title: string;
  fileURL: string;
  initialPage?: number;
  onClose: () => void;
}

export function PdfViewer({ noteId, title, fileURL, initialPage = 1, onClose }: PdfViewerProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState(initialPage);
  const [scale, setScale] = useState(1.2);
  const [jumpInput, setJumpInput] = useState(String(initialPage));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const saveProgressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: bookmarks = [], refetch: refetchBookmarks } = useGetNoteBookmarks(
    user?.uid ?? "",
    noteId,
    { query: { enabled: !!user, queryKey: ["bookmarks", user?.uid, noteId] } }
  );

  const { mutate: addBookmark } = useAddNoteBookmark();
  const { mutate: deleteBookmark } = useDeleteNoteBookmark();
  const { mutate: upsertProgress } = useUpsertNoteProgress();

  const isBookmarked = bookmarks.some((b) => b.page === pageNumber);

  const saveProgress = useCallback(
    (page: number, total: number) => {
      if (!user || !total) return;
      if (saveProgressTimer.current) clearTimeout(saveProgressTimer.current);
      saveProgressTimer.current = setTimeout(() => {
        upsertProgress(
          { data: { userId: user.uid, noteId, lastPage: page, totalPages: total } },
          {
            onSuccess: () => {
              queryClient.invalidateQueries({ queryKey: ["noteProgress", user.uid] });
            },
          }
        );
      }, 800);
    },
    [user, noteId, upsertProgress, queryClient]
  );

  useEffect(() => {
    return () => {
      if (saveProgressTimer.current) clearTimeout(saveProgressTimer.current);
    };
  }, []);

  function onDocumentLoadSuccess({ numPages: total }: { numPages: number }) {
    setNumPages(total);
    setLoading(false);
    const startPage = Math.min(initialPage, total);
    setPageNumber(startPage);
    setJumpInput(String(startPage));
    saveProgress(startPage, total);
  }

  function goToPage(page: number) {
    const clamped = Math.max(1, Math.min(page, numPages));
    setPageNumber(clamped);
    setJumpInput(String(clamped));
    saveProgress(clamped, numPages);
  }

  function handleJumpSubmit(e: React.FormEvent) {
    e.preventDefault();
    const n = parseInt(jumpInput, 10);
    if (!isNaN(n)) goToPage(n);
  }

  function toggleBookmark() {
    if (!user) {
      toast({ title: "Sign in required", description: "Sign in to save bookmarks." });
      return;
    }
    if (isBookmarked) {
      deleteBookmark(
        { userId: user.uid, noteId, page: pageNumber },
        { onSuccess: () => refetchBookmarks() }
      );
    } else {
      addBookmark(
        { data: { userId: user.uid, noteId, page: pageNumber } },
        {
          onSuccess: () => {
            refetchBookmarks();
            toast({ title: "Bookmark added", description: `Page ${pageNumber} bookmarked.` });
          },
        }
      );
    }
  }

  const progressPct = numPages > 0 ? Math.round((pageNumber / numPages) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-border/60 bg-card/80 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <FileText className="h-5 w-5 text-primary shrink-0" />
          <span className="font-semibold text-sm truncate max-w-xs">{title}</span>
          {numPages > 0 && (
            <Badge variant="outline" className="text-[11px] shrink-0">
              {progressPct}% read
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setScale((s) => Math.max(0.6, s - 0.2))}
            title="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="text-xs text-muted-foreground w-10 text-center">
            {Math.round(scale * 100)}%
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setScale((s) => Math.min(2.5, s + 0.2))}
            title="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setScale(1.2)}
            title="Reset zoom"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>

          <div className="w-px h-5 bg-border/60 mx-1" />

          <Button
            variant={isBookmarked ? "default" : "ghost"}
            size="icon"
            className="h-8 w-8"
            onClick={toggleBookmark}
            title={isBookmarked ? "Remove bookmark" : "Bookmark this page"}
          >
            {isBookmarked ? (
              <BookmarkCheck className="h-4 w-4" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5"
            onClick={() => setSidebarOpen((o) => !o)}
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span className="text-xs">Bookmarks</span>
            {bookmarks.length > 0 && (
              <Badge variant="secondary" className="text-[10px] h-4 px-1.5">
                {bookmarks.length}
              </Badge>
            )}
          </Button>

          <div className="w-px h-5 bg-border/60 mx-1" />

          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-auto bg-muted/30" data-testid="pdf-document-container">
            <div className="flex justify-center py-4 px-2">
              {loading && (
                <div className="flex flex-col gap-3 items-center mt-12">
                  <Skeleton className="w-[600px] h-[800px] rounded-lg" />
                </div>
              )}
              <Document
                file={fileURL}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadError={() => setLoading(false)}
                loading=""
                className={loading ? "hidden" : ""}
              >
                <Page
                  pageNumber={pageNumber}
                  scale={scale}
                  className="shadow-xl rounded overflow-hidden"
                  renderTextLayer={true}
                  renderAnnotationLayer={true}
                />
              </Document>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 px-4 py-2.5 border-t border-border/60 bg-card/80 backdrop-blur-sm shrink-0">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => goToPage(pageNumber - 1)}
              disabled={pageNumber <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <form onSubmit={handleJumpSubmit} className="flex items-center gap-2">
              <Input
                type="number"
                min={1}
                max={numPages || 1}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                className="w-16 h-8 text-center text-sm"
                data-testid="pdf-page-input"
              />
              <span className="text-sm text-muted-foreground">/ {numPages || "—"}</span>
            </form>

            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => goToPage(pageNumber + 1)}
              disabled={pageNumber >= numPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {sidebarOpen && (
          <div className="w-64 border-l border-border/60 bg-card/60 backdrop-blur-sm flex flex-col shrink-0">
            <div className="px-4 py-3 border-b border-border/40">
              <h3 className="text-sm font-semibold">Bookmarks</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {bookmarks.length === 0 ? "No bookmarks yet" : `${bookmarks.length} saved`}
              </p>
            </div>
            <ScrollArea className="flex-1">
              <div className="p-3 space-y-1.5">
                {bookmarks.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-8">
                    Click the bookmark icon in the toolbar to save the current page.
                  </p>
                ) : (
                  bookmarks.map((bm) => (
                    <div
                      key={bm.id}
                      className={cn(
                        "flex items-center justify-between gap-2 px-3 py-2 rounded-lg cursor-pointer text-sm transition-colors",
                        bm.page === pageNumber
                          ? "bg-primary/15 text-primary"
                          : "hover:bg-muted/50"
                      )}
                      onClick={() => goToPage(bm.page)}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <BookmarkCheck className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                        <span className="font-medium">Page {bm.page}</span>
                        {bm.label && (
                          <span className="text-xs text-muted-foreground truncate">{bm.label}</span>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!user) return;
                          deleteBookmark(
                            { userId: user.uid, noteId, page: bm.page },
                            { onSuccess: () => refetchBookmarks() }
                          );
                        }}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        )}
      </div>

      {numPages > 0 && (
        <div className="h-1 bg-muted shrink-0">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}
    </div>
  );
}
