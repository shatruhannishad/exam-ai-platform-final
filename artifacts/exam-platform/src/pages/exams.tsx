import { useGetExamCategories, useGetMockTests, getGetMockTestsQueryKey } from "@workspace/api-client-react";
import { PageMeta } from "@/components/PageMeta";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link, useSearch } from "wouter";
import { ChevronRight, Activity, Clock, FileText, Lock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { CategoryIcon } from "@/lib/icon-map";
import { ExamSearchBar } from "@/components/exam-search-bar";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const itemVariants = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } };

const DIFF_COLORS: Record<string, string> = {
  hard: "border-red-500/30 text-red-500 bg-red-500/10",
  medium: "border-blue-500/30 text-blue-500 bg-blue-500/10",
  easy: "border-emerald-500/30 text-emerald-500 bg-emerald-500/10",
};

export default function Exams() {
  const urlSearch = useSearch();

  const initialQ = useMemo(() => {
    const p = new URLSearchParams(urlSearch);
    return p.get("q") ?? "";
  }, [urlSearch]);

  const [search, setSearch] = useState(initialQ);

  useEffect(() => {
    setSearch(initialQ);
  }, [initialQ]);

  const { data: categories, isLoading } = useGetExamCategories();

  const filteredCategories = useMemo(() => {
    if (!categories) return [];
    if (!search.trim()) return categories;
    const q = search.toLowerCase();
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.description ?? "").toLowerCase().includes(q),
    );
  }, [categories, search]);

  // Mock test search — only when there is a query
  const testSearchParams = { search: search.trim() || undefined, limit: 12 };
  const { data: matchedTests, isLoading: testsLoading } = useGetMockTests(
    testSearchParams as Parameters<typeof useGetMockTests>[0],
    {
      query: {
        enabled: !!search.trim(),
        queryKey: getGetMockTestsQueryKey(testSearchParams as Parameters<typeof useGetMockTests>[0]),
      },
    },
  );

  const hasSearchResults =
    filteredCategories.length > 0 || (matchedTests?.length ?? 0) > 0;

  const SITE_URL = (import.meta.env.VITE_SITE_URL as string | undefined) ?? "https://examai.in";

  return (
    <div className="container max-w-screen-2xl py-12 space-y-12">
      <PageMeta
        title="Exam Directory"
        description="Browse all Indian competitive exam categories — SSC, UPSC, Banking, Railway, CTET, Police, Defence and more. Find mock tests and study material for every exam."
        keywords="exam categories India, SSC exam, UPSC exam, banking exam preparation, railway exam, CTET, competitive exam list, government exam"
        canonical="/exams"
        schema={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "name": "Exam Directory — All Indian Competitive Exams",
          "description": "Browse all Indian competitive exam categories — SSC, UPSC, Banking, Railway, CTET, Police, Defence and more.",
          "url": `${SITE_URL}/exams`,
          "isPartOf": { "@type": "WebSite", "name": "ExamAI", "url": SITE_URL },
        }}
      />
      {/* Header */}
      <div className="space-y-4 max-w-3xl">
        <h1 className="text-4xl font-extrabold tracking-tight">Exam Directory</h1>
        <p className="text-xl text-muted-foreground">
          Browse preparation material for all major competitive exams.
        </p>
      </div>

      {/* Search bar */}
      <ExamSearchBar
        value={search}
        onChange={setSearch}
        size="lg"
        className="max-w-xl"
        data-testid="input-search-exams"
      />

      {/* ── Categories ── */}
      <section className="space-y-6">
        {search.trim() && (
          <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
            Exam Categories {filteredCategories.length > 0 && `(${filteredCategories.length})`}
          </h2>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-48 w-full rounded-xl glass-card" data-testid={`skeleton-exam-${i}`} />
            ))}
          </div>
        ) : filteredCategories.length > 0 ? (
          <motion.div
            key={search}
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {filteredCategories.map((cat) => (
              <motion.div key={cat.id} variants={itemVariants}>
                <Link href={`/exams/${cat.slug}`}>
                  <Card
                    className="group hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 cursor-pointer h-full glass-card border-border/50 flex flex-col hover:border-primary/50"
                    data-testid={`card-exam-${cat.slug}`}
                  >
                    <CardHeader>
                      <div className="flex justify-between items-start mb-4">
                        <div
                          className="h-12 w-12 rounded-lg flex items-center justify-center text-white shrink-0"
                          style={{ background: `linear-gradient(135deg, ${cat.color ?? "#6366f1"}99, ${cat.color ?? "#6366f1"}55)` }}
                        >
                          <CategoryIcon name={cat.icon} fallback={cat.name.charAt(0)} className="h-6 w-6" />
                        </div>
                        <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                      <CardTitle className="text-xl tracking-tight">{cat.name}</CardTitle>
                      <CardDescription className="line-clamp-2 text-sm leading-relaxed">
                        {cat.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="mt-auto pt-4 flex gap-6 text-sm font-semibold border-t border-border/20 bg-muted/10">
                      <div className="flex flex-col">
                        <span className="text-foreground text-lg">{cat.testsCount}</span>
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Mock Tests</span>
                      </div>
                      <div className="w-px bg-border/50" />
                      <div className="flex flex-col">
                        <span className="text-foreground text-lg">{cat.questionsCount}</span>
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Questions</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        ) : !search.trim() ? null : (
          <p className="text-sm text-muted-foreground py-4">No exam categories match "{search}".</p>
        )}
      </section>

      {/* ── Mock Tests (search-only) ── */}
      {search.trim() && (
        <section className="space-y-6">
          <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
            Mock Tests {!testsLoading && matchedTests && `(${matchedTests.length})`}
          </h2>

          {testsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[180px] rounded-xl" />
              ))}
            </div>
          ) : matchedTests && matchedTests.length > 0 ? (
            <motion.div
              key={`tests-${search}`}
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            >
              {matchedTests.map((test) => (
                <motion.div key={test.id} variants={itemVariants}>
                  <Card className="flex flex-col h-full group hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 glass-card border-border/50 hover:border-primary/50 cursor-pointer">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start mb-2 gap-2">
                        <Badge variant="outline" className={`uppercase text-[10px] tracking-wider font-semibold ${DIFF_COLORS[test.difficulty] ?? DIFF_COLORS.medium}`}>
                          {test.difficulty}
                        </Badge>
                        {test.isPremium && (
                          <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px] uppercase font-bold">
                            <Lock className="h-3 w-3 mr-1" /> PRO
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-base line-clamp-2 leading-tight">{test.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex items-center gap-4 text-xs font-medium text-muted-foreground pt-0 mt-auto border-t border-border/20 pt-3">
                      <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-primary/70" />{test.duration}m</span>
                      <span className="flex items-center gap-1.5"><FileText className="h-3.5 w-3.5 text-primary/70" />{test.totalQuestions} Qs</span>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <p className="text-sm text-muted-foreground py-4">No mock tests match "{search}".</p>
          )}
        </section>
      )}

      {/* No results at all */}
      {search.trim() && !isLoading && !testsLoading && !hasSearchResults && (
        <div className="py-24 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
          <Activity className="h-10 w-10 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground">No results found</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Nothing matched "{search}". Try a different keyword.
          </p>
        </div>
      )}
    </div>
  );
}
