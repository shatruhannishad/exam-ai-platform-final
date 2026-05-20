import {
  useGetExamCategories,
  useGetExamCategoryBySlug,
  getGetExamCategoryBySlugQueryKey,
  useGetSubcategories,
  getGetSubcategoriesQueryKey,
  useGetMockTests,
  getGetMockTestsQueryKey,
  useGetNotes,
  getGetNotesQueryKey,
  useGetPracticeQuestions,
  getGetPracticeQuestionsQueryKey,
  useGetCategoryStats,
  getGetCategoryStatsQueryKey,
} from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { useState, useMemo } from "react";
import { PageMeta } from "@/components/PageMeta";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChevronRight,
  Clock,
  FileText,
  Lock,
  Activity,
  Dumbbell,
  ArrowRight,
  BookOpen,
  Archive,
  Download,
  Search,
  X,
  BarChart2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { CategoryIcon } from "@/lib/icon-map";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0 },
};

const DIFF_COLORS: Record<string, string> = {
  hard: "border-red-500/30 text-red-500 bg-red-500/10",
  medium: "border-blue-500/30 text-blue-500 bg-blue-500/10",
  easy: "border-emerald-500/30 text-emerald-500 bg-emerald-500/10",
};

// ─── Difficulty Breakdown Bar Chart ─────────────────────────────────────────
interface DiffStats {
  total: number;
  easy: number;
  medium: number;
  hard: number;
}

function DifficultyBreakdown({
  stats,
  loading,
}: {
  stats: DiffStats | undefined;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="flex flex-col gap-1.5 min-w-[180px]">
        <Skeleton className="h-3 w-full rounded-full" />
        <Skeleton className="h-3 w-full rounded-full" />
        <Skeleton className="h-3 w-full rounded-full" />
      </div>
    );
  }
  if (!stats || stats.total === 0) return null;

  const pct = (n: number) => Math.round((n / stats.total) * 100);

  const tiers: {
    label: string;
    key: keyof Omit<DiffStats, "total">;
    bar: string;
    text: string;
    bg: string;
  }[] = [
    {
      label: "Easy",
      key: "easy",
      bar: "bg-emerald-500",
      text: "text-emerald-400",
      bg: "bg-emerald-500/10 border-emerald-500/25",
    },
    {
      label: "Med",
      key: "medium",
      bar: "bg-blue-500",
      text: "text-blue-400",
      bg: "bg-blue-500/10 border-blue-500/25",
    },
    {
      label: "Hard",
      key: "hard",
      bar: "bg-red-500",
      text: "text-red-400",
      bg: "bg-red-500/10 border-red-500/25",
    },
  ];

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <span className="w-px h-5 bg-border/50 hidden sm:block" />
      <div className="flex items-center gap-1.5">
        <BarChart2 className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Difficulty
        </span>
      </div>
      {/* Badge row */}
      <div className="flex items-center gap-1.5">
        {tiers.map(({ label, key, text, bg }) => (
          <span
            key={key}
            className={`border ${bg} ${text} px-2 py-0.5 rounded-md text-xs font-bold tabular-nums`}
          >
            {label} {stats[key]}
          </span>
        ))}
      </div>
      {/* Stacked proportion bar */}
      <div className="flex h-2 w-28 rounded-full overflow-hidden gap-px shrink-0 hidden sm:flex">
        {tiers.map(({ key, bar }) => {
          const p = pct(stats[key]);
          return p > 0 ? (
            <div
              key={key}
              title={`${tiers.find((t) => t.key === key)?.label}: ${stats[key]} (${p}%)`}
              className={`${bar} transition-all duration-500`}
              style={{ width: `${p}%` }}
            />
          ) : null;
        })}
      </div>
      <span className="text-xs font-semibold text-muted-foreground tabular-nums">
        {stats.total} total
      </span>
    </div>
  );
}

/**
 * Explicit tab order for known parent categories.
 * Slugs listed here are sorted by their index; unlisted slugs sort after.
 */
const TAB_ORDER: Record<string, string[]> = {
  "cg-teacher-2026": [
    "mock-tests",
    "practice-sets",
    "hindi-pedagogy",
    "hindi-grammar",
    "cg-gk",
    "reasoning",
    "environment",
    "english",
    "english-pedagogy",
    "previous-year-papers",
  ],
};

function sortSubcategories<T extends { slug: string }>(
  parentSlug: string,
  subs: T[],
): T[] {
  const order = TAB_ORDER[parentSlug];
  if (!order) return subs;
  const rank = (slug: string) => {
    const i = order.indexOf(slug);
    return i === -1 ? order.length : i;
  };
  return [...subs].sort((a, b) => rank(a.slug) - rank(b.slug));
}

/** Determine how a subcategory tab should render its content */
function getTabType(
  slug: string,
): "mock-tests" | "practice" | "topic" | "papers" {
  if (slug.includes("mock-test") || slug.includes("mock_test"))
    return "mock-tests";
  if (slug.includes("practice-set") || slug.includes("practice_set"))
    return "practice";
  if (slug.includes("previous") || slug.includes("paper")) return "papers";
  return "topic";
}

// ─── Mock Tests Panel ──────────────────────────────────────────────────────
function MockTestsPanel({
  tests,
  loading,
  categorySlug,
}: {
  tests:
    | {
        id: string;
        title: string;
        duration: number;
        totalQuestions: number;
        difficulty: string;
        isPremium: boolean;
      }[]
    | undefined;
  loading: boolean;
  categorySlug: string;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[200px] rounded-xl glass-card" />
        ))}
      </div>
    );
  }
  if (!tests || tests.length === 0) {
    return (
      <div className="py-16 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
        <Activity className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
        <p className="text-sm font-semibold text-muted-foreground">
          No mock tests available in this section yet.
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Check back soon or explore another section.
        </p>
      </div>
    );
  }
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
    >
      {tests.map((test) => (
        <motion.div key={test.id} variants={itemVariants}>
          <Card className="flex flex-col h-full group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 glass-card border-border/50 hover:border-primary/50">
            <CardHeader>
              <div className="flex justify-between items-start mb-2 gap-2">
                <Badge
                  variant="outline"
                  className={`uppercase text-[10px] tracking-wider font-semibold ${DIFF_COLORS[test.difficulty] ?? DIFF_COLORS.medium}`}
                >
                  {test.difficulty}
                </Badge>
                {test.isPremium && (
                  <Badge
                    variant="outline"
                    className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px] uppercase font-bold tracking-wider"
                  >
                    <Lock className="h-3 w-3 mr-1" /> PRO
                  </Badge>
                )}
              </div>
              <CardTitle className="line-clamp-2 text-base leading-tight">
                {test.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 pb-3">
              <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground border-t border-border/30 pt-3">
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-primary/70" />
                  <span>{test.duration}m</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-primary/70" />
                  <span>{test.totalQuestions} Qs</span>
                </div>
              </div>
            </CardContent>
            <CardFooter className="pt-0">
              <Link href={`/exam/${test.id}`} className="w-full">
                <Button
                  className="w-full font-bold text-xs"
                  variant={test.isPremium ? "secondary" : "default"}
                  size="sm"
                >
                  {test.isPremium ? "Unlock" : "Start Test"}
                </Button>
              </Link>
            </CardFooter>
          </Card>
        </motion.div>
      ))}
    </motion.div>
  );
}

// ─── Practice Sets Panel ────────────────────────────────────────────────────
function PracticePanel({
  tests,
  loading,
  categorySlug,
  parentSlug,
}: {
  tests:
    | {
        id: string;
        title: string;
        duration: number;
        totalQuestions: number;
        difficulty: string;
        isPremium: boolean;
      }[]
    | undefined;
  loading: boolean;
  categorySlug: string;
  parentSlug: string;
}) {
  return (
    <div className="space-y-6">
      {/* Practice mode CTA */}
      <div className="flex flex-col sm:flex-row gap-4 p-6 rounded-xl border border-primary/20 bg-primary/5">
        <div className="flex-1">
          <h3 className="font-bold text-lg mb-1">Practice Mode</h3>
          <p className="text-muted-foreground text-sm">
            Practice questions one by one with instant feedback and
            explanations. Great for revision and concept clarity.
          </p>
        </div>
        <div className="flex items-center shrink-0">
          <Link href={`/practice/${parentSlug}`}>
            <Button className="font-bold" size="lg">
              <Dumbbell className="h-4 w-4 mr-2" /> Start Practice
            </Button>
          </Link>
        </div>
      </div>
      {/* Practice tests below CTA */}
      <MockTestsPanel
        tests={tests}
        loading={loading}
        categorySlug={categorySlug}
      />
    </div>
  );
}

// ─── Topic Section Panel ────────────────────────────────────────────────────
function TopicPanel({
  questions,
  loading,
  subSlug,
  subName,
  parentSlug,
}: {
  questions:
    | {
        id: string;
        text: string;
        options: string[];
        correctAnswer: number;
        difficulty: string;
        subject: string;
        explanation?: string | null;
      }[]
    | undefined;
  loading: boolean;
  subSlug: string;
  subName: string;
  parentSlug: string;
}) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* CTA row */}
      <div className="flex flex-col sm:flex-row gap-4 p-5 rounded-xl border border-primary/20 bg-primary/5">
        <div className="flex-1">
          <h3 className="font-bold text-base mb-1">
            {subName} — Practice Session
          </h3>
          <p className="text-muted-foreground text-sm">
            Work through questions from this section with instant explanations
            to pinpoint weak spots.
          </p>
        </div>
        <div className="flex items-center shrink-0 gap-2">
          <Link href={`/practice/${subSlug}`}>
            <Button className="font-bold" size="sm">
              <Dumbbell className="h-3.5 w-3.5 mr-2" /> Practice This Section
            </Button>
          </Link>
          <Link href={`/mock-tests?category=${subSlug}`}>
            <Button variant="outline" size="sm" className="font-bold">
              Tests <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Sample questions preview */}
      {questions && questions.length > 0 ? (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-3"
        >
          {questions.slice(0, 5).map((q, idx) => (
            <motion.div key={q.id} variants={itemVariants}>
              <Card className="glass-card border-border/50 p-4">
                <div className="flex gap-3">
                  <span className="text-xs font-bold text-muted-foreground shrink-0 mt-0.5">
                    Q{idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium leading-relaxed line-clamp-2">
                      {q?.text ?? ""}
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      <Badge
                        variant="outline"
                        className={`text-[10px] uppercase tracking-wider font-semibold ${DIFF_COLORS[q.difficulty] ?? DIFF_COLORS.medium}`}
                      >
                        {q.difficulty}
                      </Badge>
                      {q.subject && (
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {q.subject}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
          <p className="text-xs text-muted-foreground text-center pt-2">
            Start a practice session to attempt all questions with full
            explanations.
          </p>
        </motion.div>
      ) : (
        <div className="py-14 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
          <BookOpen className="h-7 w-7 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-sm font-semibold text-muted-foreground">
            No questions yet in this section.
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Questions can be added via the admin panel.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Previous Year Papers Panel ─────────────────────────────────────────────
function PapersPanel({
  tests,
  testsLoading,
  notes,
  notesLoading,
  categorySlug,
}: {
  tests:
    | {
        id: string;
        title: string;
        duration: number;
        totalQuestions: number;
        difficulty: string;
        isPremium: boolean;
      }[]
    | undefined;
  testsLoading: boolean;
  notes:
    | {
        id: string;
        title: string;
        description?: string | null;
        isPremium: boolean;
        fileType: string;
        price?: number | null;
        fileURL?: string | null;
      }[]
    | undefined;
  notesLoading: boolean;
  categorySlug: string;
}) {
  const hasNotes = !notesLoading && notes && notes.length > 0;
  const hasTests = !testsLoading && tests && tests.length > 0;

  if (notesLoading || testsLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-[160px] rounded-xl" />
        ))}
      </div>
    );
  }

  if (!hasNotes && !hasTests) {
    return (
      <div className="py-16 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
        <Archive className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
        <p className="text-sm font-semibold text-muted-foreground">
          No previous year papers yet.
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Papers will be added as PDFs and practice tests soon.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* PDF Notes */}
      {hasNotes && (
        <section className="space-y-4">
          <h3 className="text-base font-extrabold tracking-tight flex items-center gap-2">
            <Archive className="h-4 w-4 text-primary" /> PDF Downloads
          </h3>
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
          >
            {notes!.map((note) => (
              <motion.div key={note.id} variants={itemVariants}>
                <Card className="flex flex-col h-full group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 glass-card border-border/50 hover:border-primary/50">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start mb-2 gap-2">
                      <Badge
                        variant="outline"
                        className="uppercase text-[10px] tracking-wider font-semibold border-border/50 bg-muted/30"
                      >
                        {note.fileType}
                      </Badge>
                      {note.isPremium && (
                        <Badge
                          variant="outline"
                          className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px] uppercase font-bold tracking-wider"
                        >
                          <Lock className="h-3 w-3 mr-1" />
                          {note.price ? `₹${note.price}` : "PRO"}
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="line-clamp-2 text-base leading-tight">
                      {note.title}
                    </CardTitle>
                    <CardDescription className="line-clamp-2 text-xs mt-1">
                      {note.description}
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="mt-auto pt-3">
                    <Button
                      className="w-full font-bold text-xs"
                      variant={note.isPremium ? "secondary" : "default"}
                      size="sm"
                    >
                      {note.isPremium ? (
                        <>
                          <Lock className="h-3.5 w-3.5 mr-1.5" />
                          {note.price ? `Buy ₹${note.price}` : "Unlock"}
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5 mr-1.5" />
                          Download
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </section>
      )}

      {/* PYP Mock Tests */}
      {hasTests && (
        <section className="space-y-4">
          <h3 className="text-base font-extrabold tracking-tight flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" /> Practice Tests
          </h3>
          <MockTestsPanel
            tests={tests}
            loading={false}
            categorySlug={categorySlug}
          />
        </section>
      )}
    </div>
  );
}

// ─── Main ExamDetail Page ────────────────────────────────────────────────────
const TAB_FILTER_THRESHOLD = 6;

export default function ExamDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [activeTab, setActiveTab] = useState(0);
  const [tabSearch, setTabSearch] = useState("");

  const { data: allCategories, isLoading: catLoading } = useGetExamCategories();
  const categoryFromList = allCategories?.find((c) => c.slug === slug);

  // Fallback: if slug isn't a top-level category, fetch it directly (subcategory section page)
  const { data: categoryBySlug, isLoading: catBySlugLoading } =
    useGetExamCategoryBySlug(slug ?? "", {
      query: {
        enabled: !!slug && !!allCategories && !categoryFromList,
        queryKey: getGetExamCategoryBySlugQueryKey(slug ?? ""),
      },
    });

  const category = categoryFromList ?? categoryBySlug ?? undefined;
  const catIsLoading = catLoading || catBySlugLoading;

  // If this is a section page (subcategory), resolve the parent for breadcrumbs
  const parentCategory = category?.parentSlug
    ? allCategories?.find((c) => c.slug === category.parentSlug)
    : null;

  const subcatParams = { parentSlug: slug ?? "" };
  const { data: subcategories, isLoading: subsLoading } = useGetSubcategories(
    subcatParams,
    {
      query: {
        enabled: !!slug,
        queryKey: getGetSubcategoriesQueryKey(subcatParams),
      },
    },
  );

  const sortedSubs = subcategories
    ? sortSubcategories(slug ?? "", subcategories)
    : undefined;
  const hasSubs = (sortedSubs?.length ?? 0) > 0;

  const showTabFilter = (sortedSubs?.length ?? 0) > TAB_FILTER_THRESHOLD;
  const visibleSubs = useMemo(() => {
    if (!sortedSubs) return sortedSubs;
    if (!tabSearch.trim()) return sortedSubs;
    const q = tabSearch.toLowerCase();
    return sortedSubs.filter((s) => s.name.toLowerCase().includes(q));
  }, [sortedSubs, tabSearch]);

  const tabsToRender = visibleSubs ?? sortedSubs;
  const safeActiveTab = Math.min(
    activeTab,
    Math.max((tabsToRender?.length ?? 1) - 1, 0),
  );
  const activeSub = hasSubs ? (tabsToRender?.[safeActiveTab] ?? null) : null;
  const activeSubSlug = activeSub?.slug ?? slug ?? "";
  const tabFilterEmpty =
    hasSubs && !!tabSearch.trim() && (visibleSubs?.length ?? 0) === 0;

  // For tab panels (has subcategories)
  const tabType = activeSub ? getTabType(activeSub.slug) : "mock-tests";

  // For direct section pages (no subcategories) — detect content type from the slug itself
  const directTabType = !hasSubs ? getTabType(slug ?? "") : null;

  // Mock tests — tab panels (non-topic) + direct section pages (non-topic)
  const testParams = {
    category: activeSubSlug?.split("---")[0],
  };
  const { data: tests, isLoading: testsLoading } = useGetMockTests(testParams, {
    query: {
      enabled: !!activeSubSlug && hasSubs && tabType !== "topic",
      queryKey: getGetMockTestsQueryKey(testParams),
    },
  });

  // Practice questions — tab topic panels
  const practiceParams = { category: activeSubSlug, limit: 10 };
  const { data: practiceQs, isLoading: practiceLoading } =
    useGetPracticeQuestions(practiceParams, {
      query: {
        enabled: !!activeSubSlug && hasSubs && tabType === "topic",
        queryKey: getGetPracticeQuestionsQueryKey(practiceParams),
      },
    });

  // Notes — tab papers panels
  const notesParams = { category: activeSubSlug };
  const { data: notes, isLoading: notesLoading } = useGetNotes(notesParams, {
    query: {
      enabled: !!activeSubSlug && hasSubs && tabType === "papers",
      queryKey: getGetNotesQueryKey(notesParams),
    },
  });

  // Direct section page — mock tests (for mock-tests / practice / papers type sections)
  const directTestParams = {
    category: (slug ?? "").split("---")[0],
  };
  const { data: directTests, isLoading: directTestsLoading } = useGetMockTests(
    directTestParams,
    {
      query: {
        enabled: !hasSubs && !!slug && directTabType !== "topic",
        queryKey: getGetMockTestsQueryKey(directTestParams),
      },
    },
  );

  // Direct section page — practice questions (for topic type sections)
  const directPracticeParams = { category: slug ?? "", limit: 10 };
  const { data: directPracticeQs, isLoading: directPracticeLoading } =
    useGetPracticeQuestions(directPracticeParams, {
      query: {
        enabled: !hasSubs && !!slug && directTabType === "topic",
        queryKey: getGetPracticeQuestionsQueryKey(directPracticeParams),
      },
    });

  // Direct section page — notes (for papers type sections)
  const directNotesParams = { category: slug ?? "" };
  const { data: directNotes, isLoading: directNotesLoading } = useGetNotes(
    directNotesParams,
    {
      query: {
        enabled: !hasSubs && !!slug && directTabType === "papers",
        queryKey: getGetNotesQueryKey(directNotesParams),
      },
    },
  );

  // Tab-level stats (updates when active tab changes on a parent page with subcategories)
  const tabStatsEnabled = hasSubs && !!activeSubSlug;
  const tabStatsParams = { category: activeSubSlug };
  const { data: tabDiffStats, isLoading: tabStatsLoading } =
    useGetCategoryStats(tabStatsParams, {
      query: {
        enabled: tabStatsEnabled,
        queryKey: getGetCategoryStatsQueryKey(tabStatsParams),
      },
    });

  // Page-level stats (for the page's own category slug — always fetched, used as hero fallback)
  const pageStatsParams = { category: slug ?? "" };
  const { data: pageDiffStats, isLoading: pageStatsLoading } =
    useGetCategoryStats(pageStatsParams, {
      query: {
        enabled: !!slug,
        queryKey: getGetCategoryStatsQueryKey(pageStatsParams),
      },
    });

  // Hero shows: when tabs exist, use tab-level stats once loaded (even if total=0, since a
  // section legitimately can have zero questions); fall back to page-level only while tab
  // stats haven't resolved yet or tabs don't exist.
  const diffStats = hasSubs
    ? tabDiffStats !== undefined
      ? tabDiffStats
      : pageDiffStats
    : pageDiffStats;

  // Loading state driven by the active query source
  const diffStatsLoading = hasSubs ? tabStatsLoading : pageStatsLoading;

  if (!catIsLoading && !category) {
    return (
      <div className="container max-w-screen-2xl py-24 text-center">
        <Activity className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
        <h1 className="text-2xl font-extrabold">Exam Not Found</h1>
        <p className="text-muted-foreground mt-2 mb-6">
          The exam category you are looking for does not exist.
        </p>
        <Link href="/exams">
          <Button>View All Exams</Button>
        </Link>
      </div>
    );
  }

  const SITE_URL =
    (import.meta.env.VITE_SITE_URL as string | undefined) ??
    "https://examai.in";
  const examSchemas: Record<string, unknown>[] = category
    ? [
        {
          "@context": "https://schema.org",
          "@type": "Course",
          name: `${category.name} — Exam Preparation`,
          description:
            category.description ??
            `Prepare for ${category.name} with mock tests, notes, and practice questions.`,
          url: `${SITE_URL}/exams/${category.slug}`,
          provider: { "@type": "Organization", name: "ExamAI", url: SITE_URL },
          educationalLevel: "competitive-exam",
          inLanguage: "en-IN",
          hasCourseInstance: {
            "@type": "CourseInstance",
            courseMode: "online",
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            {
              "@type": "ListItem",
              position: 2,
              name: "Exams",
              item: `${SITE_URL}/exams`,
            },
            ...(parentCategory
              ? [
                  {
                    "@type": "ListItem",
                    position: 3,
                    name: parentCategory.name,
                    item: `${SITE_URL}/exams/${parentCategory.slug}`,
                  },
                  {
                    "@type": "ListItem",
                    position: 4,
                    name: category.name,
                    item: `${SITE_URL}/exams/${category.slug}`,
                  },
                ]
              : [
                  {
                    "@type": "ListItem",
                    position: 3,
                    name: category.name,
                    item: `${SITE_URL}/exams/${category.slug}`,
                  },
                ]),
          ],
        },
      ]
    : [];

  return (
    <div className="container max-w-screen-2xl py-12 space-y-12">
      <PageMeta
        title={
          category
            ? `${category.name} — Mock Tests & Study Material`
            : "Exam Details"
        }
        description={
          category?.description ??
          `Get mock tests, notes, and practice questions for ${category?.name ?? "this exam"} on ExamAI.`
        }
        ogTitle={category ? `${category.name} | ExamAI` : undefined}
        keywords={
          category
            ? `${category.name} mock test, ${category.name} preparation, ${category.name} study material, ${category.name} online test`
            : undefined
        }
        canonical={category ? `/exams/${category.slug}` : undefined}
        schema={examSchemas.length > 0 ? examSchemas : undefined}
      />
      {/* ── Breadcrumb ── */}
      <nav className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-muted-foreground flex-wrap">
        <Link href="/exams" className="hover:text-primary transition-colors">
          All Exams
        </Link>
        {parentCategory ? (
          <>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <Link
              href={`/exams/${parentCategory.slug}`}
              className="hover:text-primary transition-colors"
            >
              {parentCategory.name}
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <span className="text-foreground/70">{category?.name}</span>
          </>
        ) : (
          category && (
            <>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <span className="text-foreground/70">{category.name}</span>
            </>
          )
        )}
      </nav>

      {/* ── Hero ── */}
      {!category ? (
        <div className="space-y-4">
          <Skeleton className="h-16 w-72" />
          <Skeleton className="h-5 w-96" />
          <Skeleton className="h-10 w-48" />
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div
              className="h-20 w-20 rounded-2xl flex items-center justify-center text-white shrink-0 border border-white/10 shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${category.color ?? "#6366f1"}99, ${category.color ?? "#6366f1"}55)`,
              }}
            >
              <CategoryIcon
                name={category.icon}
                fallback={category.name.charAt(0)}
                className="h-9 w-9"
              />
            </div>
            <div className="space-y-1">
              {parentCategory && (
                <p className="text-xs font-bold uppercase tracking-widest text-primary/70">
                  {parentCategory.name}
                </p>
              )}
              <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
                {category.name}
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl">
                {category.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border/30">
            <span className="bg-muted/40 px-3 py-1.5 rounded-lg text-sm font-semibold text-muted-foreground">
              {category.testsCount ?? 0} Mock Tests
            </span>
            <span className="bg-muted/40 px-3 py-1.5 rounded-lg text-sm font-semibold text-muted-foreground">
              {diffStats !== undefined
                ? diffStats.total
                : (category.questionsCount ?? 0)}{" "}
              Questions
            </span>
            <DifficultyBreakdown
              stats={diffStats}
              loading={diffStatsLoading && diffStats === undefined}
            />
            <Link href={`/practice/${slug}`}>
              <Button size="sm" className="font-bold ml-2" variant="outline">
                <Dumbbell className="h-3.5 w-3.5 mr-2" /> Start Practice
              </Button>
            </Link>
            <Link href={`/mock-tests?category=${slug}`}>
              <Button size="sm" className="font-bold">
                View All Tests <ArrowRight className="h-3.5 w-3.5 ml-2" />
              </Button>
            </Link>
          </div>
        </motion.div>
      )}

      {/* ── Tab Bar (parent category with subcategories) ── */}
      {subsLoading ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-32 rounded-lg shrink-0" />
          ))}
        </div>
      ) : hasSubs ? (
        <div className="space-y-2">
          {/* Tab search — only shown when there are many subcategories */}
          {showTabFilter && (
            <div className="relative w-full max-w-xs group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground transition-colors group-focus-within:text-primary" />
              <Input
                value={tabSearch}
                onChange={(e) => {
                  setTabSearch(e.target.value);
                  setActiveTab(0);
                }}
                placeholder="Filter sections..."
                className="h-9 pl-9 pr-8 text-sm bg-card/60 backdrop-blur-sm border-border/50 focus:border-primary/60"
                data-testid="input-filter-tabs"
              />
              {tabSearch && (
                <button
                  onClick={() => {
                    setTabSearch("");
                    setActiveTab(0);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Clear filter"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <div className="border-b border-border/40 overflow-x-auto">
            {tabsToRender && tabsToRender.length > 0 ? (
              <div className="flex gap-1 min-w-max pb-0">
                {tabsToRender.map((sub, idx) => (
                  <button
                    key={sub.id}
                    onClick={() => setActiveTab(idx)}
                    className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
                      safeActiveTab === idx
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <CategoryIcon
                      name={sub.icon}
                      fallback={sub.name.charAt(0)}
                      className="h-3.5 w-3.5 shrink-0"
                    />
                    {sub.name}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-3 px-1">
                No sections match "{tabSearch}".
              </p>
            )}
          </div>
        </div>
      ) : null}

      {/* ── Content ── */}
      <section className="space-y-6">
        {/* Section header row (when on a tabbed parent page) */}
        {hasSubs && activeSub && (
          <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 flex-wrap">
              <div
                className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${activeSub.color ?? "#6366f1"}55, ${activeSub.color ?? "#6366f1"}22)`,
                }}
              >
                <CategoryIcon
                  name={activeSub.icon}
                  fallback={activeSub.name.charAt(0)}
                  className="h-4 w-4 text-primary"
                />
              </div>
              <h2 className="text-xl font-extrabold tracking-tight">
                {activeSub.name}
              </h2>
              {activeSub.description && (
                <span className="text-sm text-muted-foreground hidden lg:block">
                  — {activeSub.description}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link href={`/exams/${activeSub.slug}`}>
                <Button
                  variant="outline"
                  size="sm"
                  className="font-bold text-xs"
                >
                  Section Page <ArrowRight className="h-3 w-3 ml-1.5" />
                </Button>
              </Link>
              {tabType !== "topic" && (
                <Link href={`/mock-tests?category=${activeSubSlug}`}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="font-bold text-xs text-muted-foreground hover:text-primary"
                  >
                    View All <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}

        {/* ── Render by type ── */}
        {tabFilterEmpty ? (
          <div className="py-16 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
            <Search className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm font-semibold text-muted-foreground">
              No sections match "{tabSearch}".
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Try a different keyword or clear the filter.
            </p>
          </div>
        ) : !hasSubs ? (
          // Direct section page — detect panel type from the slug
          directTabType === "practice" ? (
            <PracticePanel
              tests={directTests}
              loading={directTestsLoading}
              categorySlug={slug ?? ""}
              parentSlug={parentCategory?.slug ?? ""}
            />
          ) : directTabType === "papers" ? (
            <PapersPanel
              tests={directTests}
              testsLoading={directTestsLoading}
              notes={directNotes}
              notesLoading={directNotesLoading}
              categorySlug={slug ?? ""}
            />
          ) : directTabType === "topic" ? (
            <TopicPanel
              questions={directPracticeQs}
              loading={directPracticeLoading}
              subSlug={slug ?? ""}
              subName={category?.name ?? ""}
              parentSlug={parentCategory?.slug ?? ""}
            />
          ) : (
            <MockTestsPanel
              tests={directTests}
              loading={directTestsLoading}
              categorySlug={slug ?? ""}
            />
          )
        ) : tabType === "mock-tests" ? (
          <MockTestsPanel
            tests={tests}
            loading={testsLoading}
            categorySlug={activeSubSlug}
          />
        ) : tabType === "practice" ? (
          <PracticePanel
            tests={tests}
            loading={testsLoading}
            categorySlug={activeSubSlug}
            parentSlug={slug ?? ""}
          />
        ) : tabType === "papers" ? (
          <PapersPanel
            tests={tests}
            testsLoading={testsLoading}
            notes={notes}
            notesLoading={notesLoading}
            categorySlug={activeSubSlug}
          />
        ) : (
          <TopicPanel
            questions={practiceQs}
            loading={practiceLoading}
            subSlug={activeSubSlug}
            subName={activeSub?.name ?? ""}
            parentSlug={slug ?? ""}
          />
        )}
      </section>
    </div>
  );
}
