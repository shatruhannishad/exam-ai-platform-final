import {
  useGetMockTests,
  useGetExamCategories,
} from "@workspace/api-client-react";
import { PageMeta } from "@/components/PageMeta";
import { useState } from "react";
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
import { Lock, Clock, FileText, Search, Activity } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useFeatureAccess } from "@/lib/use-feature-access";
import { useAuth } from "@/lib/auth-context";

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

function PremiumTestFooter({ testId }: { testId: string }) {
  const { canAccess } = useFeatureAccess("premium-mock-tests");
  const { user } = useAuth();

  if (!user) {
    return (
      <Link href="/login" className="w-full">
        <Button className="w-full font-bold" variant="secondary">
          <Lock className="h-4 w-4 mr-2" /> Sign in to Access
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
          data-testid={`btn-start-test-${testId}`}
        >
          <Lock className="h-4 w-4 mr-2" /> Unlock Premium Test
        </Button>
      </Link>
    );
  }

  return (
    <Link href={`/exam/${testId}`} className="w-full">
      <Button
        className="w-full font-bold"
        data-testid={`btn-start-test-${testId}`}
      >
        Execute Test
      </Button>
    </Link>
  );
}

function MockTestSkeleton() {
  return (
    <Card className="flex flex-col h-full glass-card border-border/50">
      <CardHeader>
        <div className="flex justify-between items-start mb-3 gap-2">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <Skeleton className="h-6 w-4/5 mb-2" />
        <Skeleton className="h-4 w-2/5" />
      </CardHeader>
      <CardContent className="flex-1 pb-4">
        <div className="flex items-center gap-6 border-t border-border/30 pt-4">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-16" />
        </div>
      </CardContent>
      <CardFooter className="pt-0">
        <Skeleton className="h-10 w-full rounded-md" />
      </CardFooter>
    </Card>
  );
}

function EmptyTests({ hasSearch }: { hasSearch: boolean }) {
  return (
    <div className="col-span-full py-24 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
      <div className="mx-auto h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-5">
        <Activity className="h-8 w-8 text-muted-foreground/40" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-1">
        {hasSearch
          ? "No tests match your search"
          : "No mock tests available yet"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-xs mx-auto">
        {hasSearch
          ? "Try clearing your search or selecting a different category."
          : "Mock tests will appear here once they are published by an admin."}
      </p>
      {hasSearch ? (
        <Button
          variant="outline"
          className="mt-6"
          onClick={() => window.location.replace("/mock-tests")}
        >
          Clear Filters
        </Button>
      ) : (
        <Link href="/dashboard">
          <Button variant="outline" className="mt-6">
            Go to Dashboard
          </Button>
        </Link>
      )}
    </div>
  );
}

export default function MockTests() {
  const urlParams = new URLSearchParams(window.location.search);
  const initialCategory = urlParams.get("category") || "all";

  const [category, setCategory] = useState<string>(initialCategory);
  const [search, setSearch] = useState("");

  const { data: categories } = useGetExamCategories();
  const { data: tests, isLoading } = useGetMockTests({
    category: category !== "all" ? category : undefined,
  });

  const filteredTests =
    tests?.filter((t) =>
      t.title.toLowerCase().includes(search.toLowerCase()),
    ) || [];
  const hasFilters = search.trim().length > 0 || category !== "all";

  const SITE_URL =
    (import.meta.env.VITE_SITE_URL as string | undefined) ??
    "https://examai.in";

  return (
    <div className="container max-w-[1600px] mx-auto py-12 space-y-8">
      <PageMeta
        title="Mock Tests — SSC, UPSC, Banking & More"
        description="Practice with full-length mock tests aligned to the latest exam patterns for SSC, UPSC, Banking, Railway and more. Timed MCQ interface, negative marking, and instant detailed results."
        keywords="mock test online, SSC mock test, UPSC mock test, banking mock test, railway mock test, free mock test India, online practice test"
        canonical="/mock-tests"
        schema={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Mock Tests for Indian Competitive Exams",
          description:
            "Full-length mock tests aligned to latest exam patterns for SSC, UPSC, Banking, Railway and more.",
          url: `${SITE_URL}/mock-tests`,
          isPartOf: { "@type": "WebSite", name: "ExamAI", url: SITE_URL },
        }}
      />
      <div className="flex flex-col md:flex-row gap-6 items-start md:items-end justify-between">
        <div className="space-y-4 max-w-3xl">
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight bg-gradient-to-r from-white via-purple-200 to-violet-400 bg-clip-text text-transparent leading-tight">
            Mock Tests
          </h1>
          <p className="text-muted-foreground text-xl leading-relaxed mt-3 max-w-2xl">
            Practice with high-fidelity mock tests aligned with the latest exam
            patterns.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tests..."
              className="pl-9 bg-card/50 backdrop-blur-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="input-search-tests"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger
              className="w-full sm:w-[200px] bg-card/50 backdrop-blur-sm"
              data-testid="select-category"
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

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <MockTestSkeleton key={i} data-testid={`skeleton-test-${i}`} />
          ))}
        </div>
      ) : filteredTests.length > 0 ? (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        >
          {filteredTests.map((test) => (
            <motion.div key={test.id} variants={itemVariants}>
              <Card className="min-h-[420px] flex flex-col h-full group overflow-hidden rounded-3xl border border-white/10 bg-black/30 backdrop-blur-md hover:shadow-2xl hover:shadow-purple-500/40 transition-all duration-300 hover:-translate-y-2 hover:border-purple-500/40">
                <CardHeader>
                  <div className="flex justify-between items-start mb-3 gap-2">
                    <Badge
                      variant="outline"
                      className={`uppercase text-[10px] tracking-wider font-semibold ${test.difficulty === "hard" ? "border-red-500/30 text-red-500 bg-red-500/10" : test.difficulty === "medium" ? "border-blue-500/30 text-blue-500 bg-blue-500/10" : "border-emerald-500/30 text-emerald-500 bg-emerald-500/10"}`}
                    >
                      {test.difficulty}
                    </Badge>
                    {test.isPremium && (
                      <Badge
                        variant="outline"
                        className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px] uppercase font-bold tracking-wider"
                      >
                        <Lock className="h-3 w-3 mr-1" /> Premium
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="line-clamp-2 text-lg leading-tight">
                    {test.title}
                  </CardTitle>
                  <CardDescription className="font-medium text-xs uppercase tracking-wider">
                    {test.category}
                  </CardDescription>
                </CardHeader>
                <div className="relative overflow-hidden rounded-2xl mt-4 mb-4">
                  <img
                    src={
                      test.title.includes("Reasoning")
                        ? "https://images.unsplash.com/photo-1501504905252-473c47e087f8?q=80&w=1200&auto=format&fit=crop"
                        : test.title.includes("Pedagogy")
                          ? "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1200&auto=format&fit=crop"
                          : test.title.includes("TET")
                            ? "https://images.unsplash.com/photo-1516321497487-e288fb19713f?q=80&w=1200&auto=format&fit=crop"
                            : "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1200&auto=format&fit=crop"
                    }
                    alt="Mock Test"
                    className="h-44 w-full object-cover brightness-90 group-hover:scale-110 transition-transform duration-500"
                  />

                  <div className="absolute top-3 left-3">
                    <Badge className="bg-purple-600 text-white border-0">
                      Premium Test
                    </Badge>
                  </div>
                </div>
                <CardContent className="flex flex-col justify-between flex-1 pb-4">
                  <div className="flex items-center gap-8 text-sm font-medium text-muted-foreground border-t border-border/30 pt-4">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-primary/70" />
                      <span>{test.duration}m</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary/70" />
                      <span>{test.totalQuestions} Qs</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="pt-0">
                  {test.isPremium ? (
                    <PremiumTestFooter testId={test.id} />
                  ) : (
                    <Link href={`/exam/${test.id}`} className="w-full">
                      <Button
                        className="w-full font-bold"
                        data-testid={`btn-start-test-${test.id}`}
                      >
                        Execute Test
                      </Button>
                    </Link>
                  )}
                </CardFooter>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <EmptyTests hasSearch={hasFilters} />
      )}
    </div>
  );
}
