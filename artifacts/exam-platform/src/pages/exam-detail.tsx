import {
  useGetExamCategories,
  useGetSubcategories, getGetSubcategoriesQueryKey,
  useGetMockTests, getGetMockTestsQueryKey,
} from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChevronRight, Clock, FileText, Lock, Activity,
  Dumbbell, ArrowRight, BookOpen,
} from "lucide-react";
import { CategoryIcon } from "@/lib/icon-map";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const itemVariants = { hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0 } };

const DIFF_COLORS: Record<string, string> = {
  hard: "border-red-500/30 text-red-500 bg-red-500/10",
  medium: "border-blue-500/30 text-blue-500 bg-blue-500/10",
  easy: "border-emerald-500/30 text-emerald-500 bg-emerald-500/10",
};

function MockTestsGrid({ tests, loading }: {
  tests: { id: string; title: string; duration: number; totalQuestions: number; difficulty: string; isPremium: boolean }[] | undefined;
  loading: boolean;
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
        <p className="text-sm font-semibold text-muted-foreground">No tests available in this section yet.</p>
        <p className="text-xs text-muted-foreground mt-1">Check back soon or explore another section.</p>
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
                  <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px] uppercase font-bold tracking-wider">
                    <Lock className="h-3 w-3 mr-1" /> PRO
                  </Badge>
                )}
              </div>
              <CardTitle className="line-clamp-2 text-base leading-tight">{test.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 pb-3">
              <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground border-t border-border/30 pt-3">
                <div className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-primary/70" /><span>{test.duration}m</span></div>
                <div className="flex items-center gap-1.5"><FileText className="h-3.5 w-3.5 text-primary/70" /><span>{test.totalQuestions} Qs</span></div>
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

export default function ExamDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [activeTab, setActiveTab] = useState(0);

  const { data: allCategories, isLoading: catLoading } = useGetExamCategories();
  const category = allCategories?.find((c) => c.slug === slug);

  const subcatParams = { parentSlug: slug ?? "" };
  const { data: subcategories, isLoading: subsLoading } = useGetSubcategories(
    subcatParams,
    { query: { enabled: !!slug, queryKey: getGetSubcategoriesQueryKey(subcatParams) } }
  );

  const hasSubs = (subcategories?.length ?? 0) > 0;
  const activeSubSlug = hasSubs ? (subcategories![activeTab]?.slug ?? slug ?? "") : (slug ?? "");

  const testParams = { category: activeSubSlug };
  const { data: tests, isLoading: testsLoading } = useGetMockTests(
    testParams,
    { query: { enabled: !!activeSubSlug, queryKey: getGetMockTestsQueryKey(testParams) } }
  );

  if (!catLoading && !category) {
    return (
      <div className="container max-w-screen-2xl py-24 text-center">
        <Activity className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
        <h1 className="text-2xl font-extrabold">Exam Not Found</h1>
        <p className="text-muted-foreground mt-2 mb-6">The exam category you are looking for does not exist.</p>
        <Link href="/exams"><Button>View All Exams</Button></Link>
      </div>
    );
  }

  return (
    <div className="container max-w-screen-2xl py-12 space-y-12">
      {/* Breadcrumb */}
      <Link
        href="/exams"
        className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors"
      >
        <ChevronRight className="h-3.5 w-3.5 rotate-180" /> All Exams
      </Link>

      {/* Hero Header */}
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
              style={{ background: `linear-gradient(135deg, ${category.color}99, ${category.color}55)` }}
            >
              <CategoryIcon name={category.icon} fallback={category.name.charAt(0)} className="h-9 w-9" />
            </div>
            <div className="space-y-1">
              <h1 className="text-4xl font-extrabold tracking-tight leading-tight">{category.name}</h1>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl">{category.description}</p>
            </div>
          </div>

          {/* Stats + CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border/30">
            <span className="bg-muted/40 px-3 py-1.5 rounded-lg text-sm font-semibold text-muted-foreground">
              {category.testsCount} Mock Tests
            </span>
            <span className="bg-muted/40 px-3 py-1.5 rounded-lg text-sm font-semibold text-muted-foreground">
              {category.questionsCount} Questions
            </span>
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

      {/* Tab Bar (subcategories) */}
      {subsLoading ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-32 rounded-lg shrink-0" />
          ))}
        </div>
      ) : hasSubs ? (
        <div className="border-b border-border/40 overflow-x-auto">
          <div className="flex gap-1 min-w-max pb-0">
            {subcategories!.map((sub, idx) => (
              <button
                key={sub.id}
                onClick={() => setActiveTab(idx)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  activeTab === idx
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <CategoryIcon name={sub.icon} fallback={sub.name.charAt(0)} className="h-3.5 w-3.5 shrink-0" />
                {sub.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Active Tab Content */}
      <section className="space-y-6">
        {hasSubs && subcategories && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BookOpen className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-extrabold tracking-tight">
                {subcategories[activeTab]?.name ?? "Mock Tests"}
              </h2>
              {subcategories[activeTab]?.description && (
                <span className="text-sm text-muted-foreground hidden sm:block">
                  — {subcategories[activeTab]?.description}
                </span>
              )}
            </div>
            <Link href={`/mock-tests?category=${activeSubSlug}`}>
              <Button variant="ghost" size="sm" className="font-bold uppercase tracking-wider text-xs text-muted-foreground hover:text-primary">
                View All <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </Link>
          </div>
        )}
        <MockTestsGrid tests={tests} loading={testsLoading} />
      </section>
    </div>
  );
}
