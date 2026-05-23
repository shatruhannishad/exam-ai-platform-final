import {
  useGetNotes,
  useGetExamCategories,
  useGetNoteProgress,
  useTrackNoteView,
} from "@workspace/api-client-react";
import { PageMeta } from "@/components/PageMeta";
import { useState, useMemo } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Lock,
  Search,
  Download,
  FileText,
  Video,
  BookOpen,
  Clock,
  Play,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { useFeatureAccess } from "@/lib/use-feature-access";
import { useAuth } from "@/lib/auth-context";
import { PdfViewer } from "@/components/PdfViewer";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

interface NoteOpenButtonProps {
  noteId: string;
  title: string;
  fileURL?: string | null;
  isPremium: boolean;
  onOpen: (
    noteId: string,
    title: string,
    fileURL: string,
    startPage?: number,
  ) => void;
  startPage?: number;
  progressPct?: number;
}

function NoteOpenButton({
  noteId,
  title,
  fileURL,
  isPremium,
  onOpen,
  startPage,
  progressPct,
}: NoteOpenButtonProps) {
  const { canAccess } = useFeatureAccess("premium-notes");
  const { user } = useAuth();
  const { toast } = useToast();

  const handleOpen = () => {
    if (fileURL) {
      onOpen(noteId, title, fileURL, startPage);
    } else {
      toast({
        title: "No file available",
        description: "This note does not have a PDF attached yet.",
      });
    }
  };

  if (!isPremium) {
    return (
      <Button
        className="w-full font-bold"
        variant="default"
        onClick={handleOpen}
        data-testid={`btn-open-${noteId}`}
      >
        {progressPct && progressPct > 0 ? (
          <>
            <Play className="h-4 w-4 mr-2" /> Continue Reading
          </>
        ) : (
          <>
            <BookOpen className="h-4 w-4 mr-2" /> Read PDF
          </>
        )}
      </Button>
    );
  }

  if (!user) {
    return (
      <Link href="/login" className="w-full">
        <Button
          className="w-full font-bold"
          variant="secondary"
          data-testid={`btn-open-${noteId}`}
        >
          <Lock className="h-4 w-4 mr-2" /> Sign in to Unlock
        </Button>
      </Link>
    );
  }

  if (!canAccess) {
    return (
      <Link href="/subscription" className="w-full">
        <Button
          className="w-full font-bold"
          variant="secondary"
          data-testid={`btn-open-${noteId}`}
        >
          <Lock className="h-4 w-4 mr-2" /> Unlock to Read
        </Button>
      </Link>
    );
  }

  return (
    <Button
      className="w-full font-bold"
      variant="default"
      onClick={handleOpen}
      data-testid={`btn-open-${noteId}`}
    >
      {progressPct && progressPct > 0 ? (
        <>
          <Play className="h-4 w-4 mr-2" /> Continue Reading
        </>
      ) : (
        <>
          <BookOpen className="h-4 w-4 mr-2" /> Read PDF
        </>
      )}
    </Button>
  );
}

function NoteCardSkeleton() {
  return (
    <Card className="flex flex-col h-full glass-card border-border/50">
      <CardHeader>
        <div className="flex justify-between items-start mb-3 gap-2">
          <Skeleton className="h-5 w-12 rounded-full" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
        <Skeleton className="h-6 w-5/6 mb-1" />
        <Skeleton className="h-6 w-3/5 mb-2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </CardHeader>
      <CardContent className="flex-1 pb-4">
        <div className="flex gap-2 border-t border-border/30 pt-4">
          <Skeleton className="h-6 w-16 rounded-md" />
          <Skeleton className="h-6 w-20 rounded-md" />
        </div>
      </CardContent>
      <CardFooter className="pt-0">
        <Skeleton className="h-10 w-full rounded-md" />
      </CardFooter>
    </Card>
  );
}

function EmptyNotes({ hasSearch }: { hasSearch: boolean }) {
  return (
    <div className="col-span-full py-24 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
      <div className="mx-auto h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-5">
        <FileText className="h-8 w-8 text-muted-foreground/40" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-1">
        {hasSearch ? "No materials match your search" : "No study material yet"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-xs mx-auto">
        {hasSearch
          ? "Try different keywords or clear your filters to see all available materials."
          : "Study materials, PDFs, and notes will appear here once they are uploaded."}
      </p>
      {hasSearch ? (
        <Button
          variant="outline"
          className="mt-6"
          onClick={() => window.location.replace("/notes")}
        >
          Clear Filters
        </Button>
      ) : (
        <Link href="/mock-tests">
          <Button variant="outline" className="mt-6">
            Browse Mock Tests Instead
          </Button>
        </Link>
      )}
    </div>
  );
}

interface ContinueReadingCardProps {
  noteId: string;
  title: string;
  category: string;
  fileURL: string;
  lastPage: number;
  totalPages: number;
  progressPct: number;
  onOpen: (
    noteId: string,
    title: string,
    fileURL: string,
    startPage?: number,
  ) => void;
}

function ContinueReadingCard({
  noteId,
  title,
  category,
  fileURL,
  lastPage,
  totalPages,
  progressPct,
  onOpen,
}: ContinueReadingCardProps) {
  return (
    <Card
      className="min-w-[240px] max-w-[260px] shrink-0 glass-card border-border/50 hover:border-primary/50 cursor-pointer group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
      onClick={() => onOpen(noteId, title, fileURL, lastPage)}
      data-testid={`continue-reading-${noteId}`}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-2 mb-3">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <BookOpen className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold line-clamp-2 leading-tight">
              {title}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">{category}</p>
          </div>
        </div>
        <div className="space-y-1.5">
          <Progress value={progressPct} className="h-1.5" />
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">
              Page {lastPage} of {totalPages}
            </span>
            <span className="text-xs font-semibold text-primary">
              {progressPct}%
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface RecentlyViewedCardProps {
  noteId: string;
  title: string;
  category: string;
  fileURL: string;
  updatedAt: string;
  onOpen: (
    noteId: string,
    title: string,
    fileURL: string,
    startPage?: number,
  ) => void;
  lastPage?: number;
}

function RecentlyViewedCard({
  noteId,
  title,
  category,
  fileURL,
  updatedAt,
  onOpen,
  lastPage,
}: RecentlyViewedCardProps) {
  const relativeTime = useMemo(() => {
    const diff = Date.now() - new Date(updatedAt).getTime();
    const hours = Math.floor(diff / 3_600_000);
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  }, [updatedAt]);

  return (
    <Card
      className="min-w-[200px] max-w-[220px] shrink-0 glass-card border-border/50 hover:border-primary/50 cursor-pointer group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
      onClick={() => onOpen(noteId, title, fileURL, lastPage)}
      data-testid={`recently-viewed-${noteId}`}
    >
      <CardContent className="p-3">
        <div className="h-7 w-7 rounded-md bg-muted/50 flex items-center justify-center mb-2">
          <FileText className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
        <p className="text-xs font-semibold line-clamp-2 leading-tight mb-1">
          {title}
        </p>
        <p className="text-[11px] text-muted-foreground">{category}</p>
        <div className="flex items-center gap-1 mt-2">
          <Clock className="h-3 w-3 text-muted-foreground/60" />
          <span className="text-[11px] text-muted-foreground/70">
            {relativeTime}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

interface ViewerState {
  noteId: string;
  title: string;
  fileURL: string;
  startPage: number;
}

export default function Notes() {
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [viewer, setViewer] = useState<ViewerState | null>(null);

  const { user } = useAuth();
  const { toast } = useToast();

  const { data: categories } = useGetExamCategories();
  const { data: notes, isLoading } = useGetNotes({
    category: category !== "all" ? category : undefined,
    search: search || undefined,
  });

  const { data: progressList = [] } = useGetNoteProgress(user?.uid ?? "", {
    query: { enabled: !!user, queryKey: ["noteProgress", user?.uid] },
  });

  const { mutate: trackView } = useTrackNoteView();

  const progressMap = useMemo(() => {
    return new Map(progressList.map((p) => [p.noteId, p]));
  }, [progressList]);

  const continueReading = useMemo(() => {
    if (!notes || progressList.length === 0) return [];
    return progressList
      .filter((p) => p.totalPages > 0 && p.lastPage < p.totalPages)
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
      .slice(0, 3)
      .map((p) => {
        const note = notes.find((n) => n.id === p.noteId);
        if (!note || !note.fileURL) return null;
        return { ...p, note };
      })
      .filter(Boolean) as Array<{
      noteId: string;
      lastPage: number;
      totalPages: number;
      updatedAt: string;
      note: NonNullable<typeof notes>[0];
    }>;
  }, [notes, progressList]);

  const recentlyViewed = useMemo(() => {
    if (!notes || progressList.length === 0) return [];
    return progressList
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
      .slice(0, 5)
      .map((p) => {
        const note = notes.find((n) => n.id === p.noteId);
        if (!note || !note.fileURL) return null;
        return { ...p, note };
      })
      .filter(Boolean) as Array<{
      noteId: string;
      lastPage: number;
      totalPages: number;
      updatedAt: string;
      note: NonNullable<typeof notes>[0];
    }>;
  }, [notes, progressList]);

  const hasFilters = search.trim().length > 0 || category !== "all";

  const getFileIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "video":
        return <Video className="h-4 w-4 mr-1" />;
      case "pdf":
        return <FileText className="h-4 w-4 mr-1 text-red-500" />;
      default:
        return <FileText className="h-4 w-4 mr-1" />;
    }
  };

  function handleOpenNote(
    noteId: string,
    title: string,
    fileURL: string,
    startPage = 1,
  ) {
    setViewer({ noteId, title, fileURL, startPage });
    trackView({ id: noteId, data: { userId: user?.uid ?? null } });
  }

  if (viewer) {
    return (
      <PdfViewer
        noteId={viewer.noteId}
        title={viewer.title}
        fileURL={viewer.fileURL}
        initialPage={viewer.startPage}
        onClose={() => setViewer(null)}
      />
    );
  }

  const SITE_URL =
    (import.meta.env.VITE_SITE_URL as string | undefined) ??
    "https://examai.in";

  return (
    <div className="container max-w-screen-2xl py-12 space-y-8">
      <PageMeta
        title="Study Material & Notes — SSC, UPSC, Banking"
        description="Download high-yield notes, PDFs, and study guides for SSC, UPSC, Banking, Railway and more. Curated study material optimized for quick revision and exam success."
        keywords="study notes SSC, UPSC study material, banking exam notes, PDF notes competitive exam, free study material India, exam preparation notes"
        canonical="/notes"
        schema={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Study Material & Notes for Indian Competitive Exams",
          description:
            "High-yield notes, PDFs, and study guides for SSC, UPSC, Banking, Railway and more.",
          url: `${SITE_URL}/notes`,
          isPartOf: { "@type": "WebSite", name: "ExamAI", url: SITE_URL },
        }}
      />
      <div className="flex flex-col md:flex-row gap-6 items-start md:items-end justify-between">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight">
            Study Material
          </h1>
          <p className="text-muted-foreground text-lg">
            High-yield notes, PDFs, and study guides optimized for quick
            revision.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search materials..."
              className="pl-9 bg-card/50 backdrop-blur-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="input-search-notes"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger
              className="w-full sm:w-[200px] bg-card/50 backdrop-blur-sm"
              data-testid="select-category-notes"
            >
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories?.map((c) => (
                <SelectItem key={c.id} value={c.slug}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="relative overflow-hidden rounded-3xl border border-purple-500/20 bg-gradient-to-br from-[#0B1020] to-[#111827] p-6 md:p-10 mb-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,#7c3aed22,transparent_40%)]" />

        <div className="relative z-10 grid lg:grid-cols-2 gap-10 items-center">
          <Badge className="mb-4 bg-purple-600 hover:bg-purple-700 w-fit">
            #1 AI Exam Platform
          </Badge>

          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-4">
            Crack Your Exam With
            <span className="text-purple-400"> Smart Study Material</span>
          </h1>

          <p className="text-lg text-gray-300 mb-6">
            High-quality PDFs, mock tests, PYQs, and AI-powered preparation for
            SSC, UPSC, Banking, Railway, CTET & CG Teacher exams.
          </p>

          <div className="flex flex-wrap gap-4">
            <Button size="lg" className="bg-purple-600 hover:bg-purple-700">
              Start Learning
            </Button>

            <Button size="lg" variant="outline">
              Browse Notes
            </Button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10">
            <div className="rounded-xl bg-black/30 p-4 border border-white/10">
              📚 5000+ Notes
            </div>

            <div className="rounded-xl bg-black/30 p-4 border border-white/10">
              📝 Mock Tests
            </div>

            <div className="rounded-xl bg-black/30 p-4 border border-white/10">
              🎯 AI Recommendations
            </div>

            <div className="rounded-xl bg-black/30 p-4 border border-white/10">
              🏆 Top Performer Badge
            </div>
          </div>
          <div className="hidden lg:flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-purple-500/20 blur-3xl rounded-full"></div>

              <div className="relative bg-black/40 border border-white/10 rounded-3xl p-6 backdrop-blur-md shadow-2xl">
                <img
                  src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1200&auto=format&fit=crop"
                  alt="Study"
                  className="w-[420px] rounded-2xl"
                />

                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="bg-purple-600/20 border border-purple-500/20 rounded-xl p-4">
                    <p className="text-2xl font-bold">50K+</p>
                    <p className="text-sm text-gray-400">Students</p>
                  </div>

                  <div className="bg-purple-600/20 border border-purple-500/20 rounded-xl p-4">
                    <p className="text-2xl font-bold">10K+</p>
                    <p className="text-sm text-gray-400">Mock Tests</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {user && continueReading.length > 0 && (
        <section className="space-y-3" data-testid="continue-reading-section">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Play className="h-4 w-4 text-primary" />
            Continue Reading
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
            {continueReading.map(({ noteId, lastPage, totalPages, note }) => {
              const progressPct =
                totalPages > 0 ? Math.round((lastPage / totalPages) * 100) : 0;
              return (
                <ContinueReadingCard
                  key={noteId}
                  noteId={noteId}
                  title={note.title}
                  category={note.category}
                  fileURL={note.fileURL!}
                  lastPage={lastPage}
                  totalPages={totalPages}
                  progressPct={progressPct}
                  onOpen={handleOpenNote}
                />
              );
            })}
          </div>
        </section>
      )}

      {user && recentlyViewed.length > 0 && (
        <section className="space-y-3" data-testid="recently-viewed-section">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            Recently Viewed
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
            {recentlyViewed.map(({ noteId, lastPage, updatedAt, note }) => (
              <RecentlyViewedCard
                key={noteId}
                noteId={noteId}
                title={note.title}
                category={note.category}
                fileURL={note.fileURL!}
                updatedAt={updatedAt}
                lastPage={lastPage}
                onOpen={handleOpenNote}
              />
            ))}
          </div>
        </section>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <NoteCardSkeleton key={i} data-testid={`skeleton-note-${i}`} />
          ))}
        </div>
      ) : notes && notes.length > 0 ? (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        >
          {notes.map((note) => {
            const progress = progressMap.get(note.id);
            const progressPct =
              progress && progress.totalPages > 0
                ? Math.round((progress.lastPage / progress.totalPages) * 100)
                : 0;

            return (
              <motion.div key={note.id} variants={itemVariants}>
                <Card
                  className="flex flex-col h-full group hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 glass-card border-border/50 hover:border-primary/50"
                  data-testid={`card-note-${note.id}`}
                >
                  <CardHeader>
                    <div className="flex justify-between items-start mb-3 gap-2">
                      <Badge
                        variant="outline"
                        className="uppercase text-[10px] tracking-wider font-semibold border-border/50 flex items-center bg-muted/30"
                      >
                        {getFileIcon(note.fileType)}
                        {note.fileType}
                      </Badge>
                      {note.isPremium && (
                        <Badge
                          variant="outline"
                          className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px] uppercase font-bold tracking-wider"
                        >
                          <Lock className="h-3 w-3 mr-1" /> PRO
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="line-clamp-2 text-lg leading-tight">
                      {note.title}
                    </CardTitle>
                    <CardDescription className="line-clamp-2 mt-2 text-sm">
                      {note.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1 pb-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground border-t border-border/30 pt-4">
                      <span className="bg-muted/50 px-2 py-1 rounded-md">
                        {note.category}
                      </span>
                      {note.subject && (
                        <span className="bg-muted/50 px-2 py-1 rounded-md">
                          {note.subject}
                        </span>
                      )}
                    </div>
                    {progressPct > 0 && (
                      <div className="mt-3 space-y-1">
                        <Progress value={progressPct} className="h-1.5" />
                        <p className="text-[11px] text-muted-foreground">
                          {progressPct}% read
                        </p>
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="pt-0 gap-2 flex-col">
                    <NoteOpenButton
                      noteId={note.id}
                      title={note.title}
                      fileURL={note.fileURL}
                      isPremium={note.isPremium}
                      onOpen={handleOpenNote}
                      startPage={progress?.lastPage}
                      progressPct={progressPct}
                    />
                    {note.fileURL && !note.isPremium && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full text-xs h-7"
                        onClick={() => {
                          window.open(
                            note.fileURL!,
                            "_blank",
                            "noopener,noreferrer",
                          );
                          trackView({
                            id: note.id,
                            data: { userId: user?.uid ?? null },
                          });
                        }}
                      >
                        <Download className="h-3 w-3 mr-1" /> Download
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      ) : (
        <EmptyNotes hasSearch={hasFilters} />
      )}
    </div>
  );
}
