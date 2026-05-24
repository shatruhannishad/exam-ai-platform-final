import {
  useGetPlatformStats,
  useGetExamCategories,
  useGetLeaderboard,
  useGetPremiumPlans,
  useGetActiveBanners,
  useGetMockTests,
  useGetPracticeQuestions,
} from "@workspace/api-client-react";
import { PageMeta } from "@/components/PageMeta";
import { ExamSearchBar } from "@/components/exam-search-bar";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Trophy,
  BookOpen,
  Target,
  CheckCircle2,
  Shield,
  Activity,
  Crown,
  Users,
  Lock,
  Star,
  ChevronLeft,
  ChevronRight,
  Smartphone,
  ExternalLink,
  TrendingUp,
  Zap,
  Award,
  ArrowUp,
  ArrowDown,
  Minus,
  BarChart3,
  FileQuestion,
  Hash,
  Timer,
  Flame,
} from "lucide-react";
import { CategoryIcon } from "@/lib/icon-map";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useEffect, useRef, useState, useCallback, useMemo } from "react";

const SITE_URL =
  (import.meta.env.VITE_SITE_URL as string | undefined) ?? "https://examai.in";

const HOME_SCHEMAS: Record<string, unknown>[] = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ExamAI",
    url: SITE_URL,
    description:
      "India's AI-powered competitive exam preparation platform for SSC, UPSC, Banking, Railway and more",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/exams?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: "ExamAI",
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: `${SITE_URL}/pwa-icon.svg` },
    description:
      "India's leading AI-powered competitive exam preparation platform",
  },
];

const containerVariants = {
  hidden: { opacity: 1 },
  visible: { opacity: 1, transition: { staggerChildren: 0.07 } },
};

const itemVariants = {
  hidden: { opacity: 1, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
};

function useCountUp(target: number, duration = 1800, start = false) {
  const [count, setCount] = useState(0);
  const raf = useRef<number | null>(null);
  const startTime = useRef<number | null>(null);

  useEffect(() => {
    if (!start || target === 0) return;
    startTime.current = null;
    const animate = (timestamp: number) => {
      if (!startTime.current) startTime.current = timestamp;
      const elapsed = timestamp - startTime.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * target));
      if (progress < 1) {
        raf.current = requestAnimationFrame(animate);
      } else {
        setCount(target);
      }
    };
    raf.current = requestAnimationFrame(animate);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [target, duration, start]);

  return count;
}

const TESTIMONIALS = [
  {
    name: "Priya Sharma",
    exam: "SSC CGL 2024",
    result: "All India Rank 47",
    avatar: "P",
    text: "ExamAI's mock tests are incredibly accurate to the actual exam pattern. The AI recommendations helped me plug my weak areas in Quantitative Aptitude.",
  },
  {
    name: "Rahul Verma",
    exam: "UPSC CSE 2024",
    result: "Cleared Prelims",
    avatar: "R",
    text: "The timed mock test engine and the subject-wise analysis are game changers. I improved my accuracy by 22% in just 6 weeks.",
  },
  {
    name: "Ananya Singh",
    exam: "IBPS PO 2024",
    result: "Selected",
    avatar: "A",
    text: "Finally a platform that takes data seriously. The leaderboard kept me motivated and the PDF notes are the best I've found anywhere.",
  },
  {
    name: "Kiran Patel",
    exam: "Railway RRB NTPC",
    result: "AIR 112",
    avatar: "K",
    text: "Used ExamAI for 3 months and went from failing mock tests to clearing the actual exam. The streak system kept me consistent every single day.",
  },
  {
    name: "Deepak Nair",
    exam: "CTET 2024",
    result: "Passed with 94%",
    avatar: "D",
    text: "The practice mode with instant explanations is brilliant. I could identify exactly which concepts I was missing and target them precisely.",
  },
];

const SCREENSHOT_PLACEHOLDERS = [
  {
    label: "Dashboard",
    gradient: "from-violet-900 via-indigo-900 to-blue-900",
    icon: <Activity className="h-12 w-12 text-blue-300/60" />,
  },
  {
    label: "Mock Test Engine",
    gradient: "from-indigo-900 via-purple-900 to-violet-900",
    icon: <Target className="h-12 w-12 text-purple-300/60" />,
  },
  {
    label: "Results Analysis",
    gradient: "from-blue-900 via-indigo-900 to-slate-900",
    icon: <Trophy className="h-12 w-12 text-amber-300/60" />,
  },
  {
    label: "Study Notes",
    gradient: "from-slate-900 via-blue-900 to-indigo-900",
    icon: <BookOpen className="h-12 w-12 text-emerald-300/60" />,
  },
];

const FLOATING_CATEGORIES = [
  {
    name: "UPSC CSE",
    slug: "upsc",
    icon: "U",
    color: "from-violet-600 to-violet-800",
  },
  {
    name: "SSC CGL",
    slug: "ssc",
    icon: "S",
    color: "from-blue-600 to-blue-800",
  },
  {
    name: "IBPS PO",
    slug: "banking",
    icon: "I",
    color: "from-emerald-600 to-emerald-800",
  },
  {
    name: "Railway",
    slug: "railway",
    icon: "R",
    color: "from-amber-600 to-amber-800",
  },
];

const BANNER_GRADIENT: Record<string, string> = {
  blue: "from-blue-900 via-indigo-900 to-blue-800",
  violet: "from-violet-900 via-purple-900 to-violet-800",
  emerald: "from-emerald-900 via-teal-900 to-emerald-800",
  amber: "from-amber-900 via-orange-900 to-amber-800",
  rose: "from-rose-900 via-pink-900 to-rose-800",
  slate: "from-slate-800 via-slate-900 to-slate-800",
};

const DIFFICULTY_COLOR: Record<string, string> = {
  easy: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  medium: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  hard: "bg-red-500/15 text-red-400 border-red-500/30",
};

function TestimonialsCarousel() {
  const [active, setActive] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const next = useCallback(
    () => setActive((p) => (p + 1) % TESTIMONIALS.length),
    [],
  );
  const prev = useCallback(
    () => setActive((p) => (p - 1 + TESTIMONIALS.length) % TESTIMONIALS.length),
    [],
  );

  useEffect(() => {
    timerRef.current = setInterval(next, 5000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [next]);

  const t = TESTIMONIALS[active];
  return (
    <div className="relative max-w-2xl mx-auto">
      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="glass-card rounded-2xl p-8 border border-border/50 bg-card/60 backdrop-blur-md shadow-xl"
        >
          <div className="flex items-start gap-4 mb-6">
            <Avatar className="h-14 w-14 border-2 border-primary/40 shrink-0">
              <AvatarFallback className="text-lg font-bold bg-primary/20 text-primary">
                {t.avatar}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="font-bold text-lg">{t.name}</div>
              <div className="text-sm text-muted-foreground font-medium">
                {t.exam}
              </div>
              <Badge className="mt-1 bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-[10px] uppercase tracking-wider font-bold">
                {t.result}
              </Badge>
            </div>
          </div>
          <blockquote className="text-muted-foreground leading-relaxed text-base italic">
            "{t.text}"
          </blockquote>
          <div className="flex mt-4 gap-0.5">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="h-4 w-4 text-amber-400 fill-amber-400" />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="flex items-center justify-center gap-4 mt-6">
        <button
          onClick={prev}
          className="h-9 w-9 rounded-full border border-border/60 bg-card/60 flex items-center justify-center hover:bg-muted/50 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex gap-2">
          {TESTIMONIALS.map((_, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`h-2 rounded-full transition-all duration-300 ${i === active ? "w-6 bg-primary" : "w-2 bg-border"}`}
            />
          ))}
        </div>
        <button
          onClick={next}
          className="h-9 w-9 rounded-full border border-border/60 bg-card/60 flex items-center justify-center hover:bg-muted/50 transition-colors"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function ScreenshotsCarousel() {
  const [active, setActive] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const next = useCallback(
    () => setActive((p) => (p + 1) % SCREENSHOT_PLACEHOLDERS.length),
    [],
  );
  const prev = useCallback(
    () =>
      setActive(
        (p) =>
          (p - 1 + SCREENSHOT_PLACEHOLDERS.length) %
          SCREENSHOT_PLACEHOLDERS.length,
      ),
    [],
  );

  useEffect(() => {
    timerRef.current = setInterval(next, 4000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [next]);

  const s = SCREENSHOT_PLACEHOLDERS[active];
  return (
    <div className="relative max-w-lg mx-auto">
      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className={`h-64 md:h-80 rounded-2xl bg-gradient-to-br ${s.gradient} border border-white/10 flex flex-col items-center justify-center gap-4 shadow-2xl`}
        >
          {s.icon}
          <span className="text-white/50 text-sm font-semibold uppercase tracking-widest">
            {s.label}
          </span>
        </motion.div>
      </AnimatePresence>
      <div className="flex items-center justify-center gap-4 mt-6">
        <button
          onClick={prev}
          className="h-9 w-9 rounded-full border border-border/60 bg-card/60 flex items-center justify-center hover:bg-muted/50 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex gap-2">
          {SCREENSHOT_PLACEHOLDERS.map((_, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`h-2 rounded-full transition-all duration-300 ${i === active ? "w-6 bg-primary" : "w-2 bg-border"}`}
            />
          ))}
        </div>
        <button
          onClick={next}
          className="h-9 w-9 rounded-full border border-border/60 bg-card/60 flex items-center justify-center hover:bg-muted/50 transition-colors"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function AnimatedStatCard({
  icon,
  value,
  label,
  delay = 0,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  delay?: number;
}) {
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const count = useCountUp(value, 1600, inView);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay }}
    >
      <Card className="border-white/10 bg-white/5 backdrop-blur-sm text-center shadow-sm hover:bg-white/10 transition-colors group">
        <CardContent className="pt-6 pb-6">
          <div className="mx-auto w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center mb-4 group-hover:bg-white/15 transition-colors">
            {icon}
          </div>
          <div className="text-2xl font-bold tracking-tight mb-1 text-white">
            {count.toLocaleString()}
          </div>
          <div className="text-[10px] text-white/50 uppercase tracking-wider font-semibold">
            {label}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function HomeBannerCarousel() {
  const { data: rawBanners } = useGetActiveBanners();
  const safeRawBanners = Array.isArray(rawBanners) ? rawBanners : [];

  const imageBanners = safeRawBanners.filter((b) => b.imageUrl);
  const count = imageBanners.length;
  const [active, setActive] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const next = useCallback(
    () => setActive((p) => (p + 1) % Math.max(count, 1)),
    [count],
  );
  const prev = useCallback(
    () => setActive((p) => (p - 1 + Math.max(count, 1)) % Math.max(count, 1)),
    [count],
  );

  useEffect(() => {
    if (count <= 1) return;
    timerRef.current = setInterval(next, 5000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [count, next]);

  if (count === 0) return null;

  const b = imageBanners[active % count];
  const gradient = BANNER_GRADIENT[b.colour] ?? BANNER_GRADIENT["blue"];

  return (
    <section className="relative w-full">
      <AnimatePresence mode="wait">
        <motion.div
          key={b.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className={`relative w-full overflow-hidden ${!b.imageUrl ? `bg-gradient-to-r ${gradient}` : ""}`}
          style={
            b.imageUrl
              ? {
                  backgroundImage: `url(${b.imageUrl})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
              : {}
          }
        >
          {b.imageUrl && (
            <div
              className={`absolute inset-0 bg-gradient-to-r ${gradient} opacity-70`}
            />
          )}
          <div className="relative z-10 container max-w-screen-2xl py-10 md:py-14 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl md:text-3xl font-extrabold text-white leading-tight">
                {b.title}
              </h2>
              <p className="text-sm md:text-base text-white/70 leading-relaxed">
                {b.message}
              </p>
            </div>
            {b.ctaLabel && (
              <div className="shrink-0">
                {b.ctaUrl ? (
                  <Link href={b.ctaUrl}>
                    <Button
                      size="lg"
                      className="bg-white/20 hover:bg-white/30 text-white border border-white/30 font-bold backdrop-blur-sm gap-2"
                    >
                      {b.ctaLabel} <ExternalLink className="h-4 w-4" />
                    </Button>
                  </Link>
                ) : (
                  <Button
                    size="lg"
                    className="bg-white/20 hover:bg-white/30 text-white border border-white/30 font-bold backdrop-blur-sm"
                  >
                    {b.ctaLabel}
                  </Button>
                )}
              </div>
            )}
          </div>
          {count > 1 && (
            <>
              <button
                onClick={prev}
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-black/30 border border-white/20 flex items-center justify-center hover:bg-black/50 transition-colors"
              >
                <ChevronLeft className="h-4 w-4 text-white" />
              </button>
              <button
                onClick={next}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-black/30 border border-white/20 flex items-center justify-center hover:bg-black/50 transition-colors"
              >
                <ChevronRight className="h-4 w-4 text-white" />
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
                {imageBanners.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActive(i)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${i === active ? "w-5 bg-white" : "w-1.5 bg-white/40"}`}
                  />
                ))}
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

function TrendingMockTests() {
  const { data: tests, isLoading } = useGetMockTests({ limit: 6 });

  return (
    <section className="py-20 border-b border-border/40">
      <div className="container max-w-screen-2xl">
        <motion.div
          initial={{ opacity: 1, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10"
        >
          <div>
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <span className="text-xs font-bold uppercase tracking-widest text-primary">
                Live Data
              </span>
            </div>
            <h2 className="text-3xl font-bold tracking-tight">
              Trending Mock Tests
            </h2>
            <p className="text-muted-foreground mt-1">
              Most-attempted tests this week, updated in real time.
            </p>
          </div>
          <Link href="/mock-tests">
            <Button
              variant="ghost"
              className="shrink-0"
              data-testid="btn-view-all-tests"
            >
              All Tests <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-44 w-full rounded-xl" />
            ))
          ) : tests && tests.length > 0 ? (
            (Array.isArray(tests) ? tests : []).map((test, idx) => (
              <motion.div
                key={test.id}
                variants={itemVariants}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.15 }}
              >
                <Link href={`/exam/${test.id}`}>
                  <Card className="group glass-card border-border/50 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/8 transition-all duration-200 cursor-pointer h-full relative overflow-hidden">
                    {test.isFeatured && (
                      <div className="absolute top-3 right-3">
                        <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30 text-[10px] uppercase tracking-wider font-bold gap-1">
                          <Flame className="h-2.5 w-2.5" /> Hot
                        </Badge>
                      </div>
                    )}
                    <CardHeader className="pb-2">
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                          <Target className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <CardTitle className="text-base leading-snug line-clamp-2 pr-8">
                            {test.title}
                          </CardTitle>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">
                              {test.category}
                            </span>
                            {test.isPremium && (
                              <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/25 text-[10px] px-1.5 py-0 font-bold gap-0.5">
                                <Crown className="h-2.5 w-2.5" /> Premium
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Hash className="h-3 w-3" /> {test.totalQuestions} Qs
                        </span>
                        <span className="flex items-center gap-1.5 font-medium">
                          <Timer className="h-3 w-3" /> {test.duration} min
                        </span>
                        {(test.attemptCount ?? 0) > 0 && (
                          <span className="flex items-center gap-1.5 font-medium text-primary/80">
                            <Users className="h-3 w-3" />{" "}
                            {(test.attemptCount ?? 0).toLocaleString()} attempts
                          </span>
                        )}
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold uppercase tracking-wider ${DIFFICULTY_COLOR[test.difficulty] ?? DIFFICULTY_COLOR.medium}`}
                        >
                          {test.difficulty}
                        </Badge>
                        {idx < 3 && (
                          <span className="text-[10px] font-bold text-primary/60 flex items-center gap-1">
                            <TrendingUp className="h-3 w-3" /> Trending #
                            {idx + 1}
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))
          ) : (
            <div className="col-span-3 py-16 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
              <Target className="h-10 w-10 text-muted-foreground/30 mx-auto mb-4" />
              <p className="font-semibold">No mock tests yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Tests will appear here once they're published.
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}

function RecentPYQs() {
  const { data: questions, isLoading } = useGetPracticeQuestions({ limit: 8 });

  return (
    <section className="py-20 bg-muted/20 border-y border-border/40">
      <div className="container max-w-screen-2xl">
        <motion.div
          initial={{ opacity: 1, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10"
        >
          <div>
            <div className="flex items-center gap-2 mb-2">
              <FileQuestion className="h-5 w-5 text-emerald-400" />
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                Previous Year Questions
              </span>
            </div>
            <h2 className="text-3xl font-bold tracking-tight">Recent PYQs</h2>
            <p className="text-muted-foreground mt-1">
              Practice with real questions from past competitive exams.
            </p>
          </div>
          <Link href="/mock-tests">
            <Button
              variant="ghost"
              className="shrink-0"
              data-testid="btn-view-all-pyqs"
            >
              Practice Mode <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid grid-cols-1 md:grid-cols-2 gap-3"
        >
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))
          ) : questions && questions.length > 0 ? (
            (Array.isArray(questions) ? questions : []).map((q) => (
              <motion.div key={q.id} variants={itemVariants}>
                <div className="group flex items-start gap-4 p-4 rounded-xl border border-border/50 bg-card/50 hover:border-primary/30 hover:bg-card/80 hover:shadow-md transition-all duration-200 cursor-default">
                  <div className="mt-0.5 h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0 group-hover:bg-emerald-500/20 transition-colors">
                    <FileQuestion className="h-4 w-4 text-emerald-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium leading-snug line-clamp-2 text-foreground/90">
                      {q.text}
                    </p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <Badge
                        variant="outline"
                        className="text-[10px] font-semibold px-1.5 py-0 border-border/50 text-muted-foreground"
                      >
                        {q.subject}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0 ${DIFFICULTY_COLOR[q.difficulty] ?? DIFFICULTY_COLOR.medium}`}
                      >
                        {q.difficulty}
                      </Badge>
                      {q.topic && (
                        <span className="text-[10px] text-muted-foreground/70 font-medium truncate max-w-[120px]">
                          {q.topic}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-wider block">
                      {q.category}
                    </span>
                    <span className="text-[10px] text-muted-foreground/40 block mt-1">
                      {q.options.length} options
                    </span>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="col-span-2 py-16 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
              <FileQuestion className="h-10 w-10 text-muted-foreground/30 mx-auto mb-4" />
              <p className="font-semibold">No questions available yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Questions will appear here once they're added to the bank.
              </p>
            </div>
          )}
        </motion.div>

        {questions && questions.length > 0 && (
          <div className="mt-8 text-center">
            <Link href="/mock-tests">
              <Button
                variant="outline"
                className="gap-2"
                data-testid="btn-start-practice"
              >
                <Zap className="h-4 w-4" /> Start Practice Session
              </Button>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

export default function Home() {
  const [categorySearch, setCategorySearch] = useState("");
  const { data: stats, isLoading: statsLoading } = useGetPlatformStats();
  const { data: categories, isLoading: categoriesLoading } =
    useGetExamCategories();
  const filteredCats = useMemo(() => {
    if (!Array.isArray(categories)) return [];
    if (!categorySearch.trim()) return categories.slice(0, 8);
    const q = categorySearch.toLowerCase();
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.description ?? "").toLowerCase().includes(q),
    );
  }, [categories, categorySearch]);
  const { data: leaderboard, isLoading: leaderboardLoading } =
    useGetLeaderboard({ limit: 5 });
  const { data: plans, isLoading: plansLoading } = useGetPremiumPlans();

  const trustBadges = useMemo(
    () => [
      {
        label: stats
          ? `${(stats?.activeStudents ?? 0).toLocaleString()}+ Students`
          : "10K+ Students",
        icon: <Users className="h-4 w-4" />,
        color: "text-blue-400 border-blue-500/30 bg-blue-500/10",
      },
      {
        label: "UPSC Certified",
        icon: <CheckCircle2 className="h-4 w-4" />,
        color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
      },
      {
        label: "SSL Secured",
        icon: <Shield className="h-4 w-4" />,
        color: "text-violet-400 border-violet-500/30 bg-violet-500/10",
      },
      {
        label: stats
          ? `${(stats?.totalQuestions ?? 0).toLocaleString()}+ Questions`
          : "50K+ Questions",
        icon: <BookOpen className="h-4 w-4" />,
        color: "text-amber-400 border-amber-500/30 bg-amber-500/10",
      },
      {
        label: "4.9 Star Rated",
        icon: <Star className="h-4 w-4" />,
        color: "text-pink-400 border-pink-500/30 bg-pink-500/10",
      },
    ],
    [stats],
  );

  return (
    <div className="flex flex-col w-full">
      <PageMeta
        title="Prepare for SSC, UPSC, Banking & More"
        description="ExamAI — India's AI-powered competitive exam preparation platform. Practice with mock tests, smart analytics, and curated study material for SSC, UPSC, Banking, Railway, CTET and more."
        ogTitle="ExamAI — AI-Powered Exam Preparation for India"
        keywords="exam preparation India, SSC mock test, UPSC preparation, banking exam, railway exam, CTET, competitive exam online, free mock test"
        canonical="/"
        schema={HOME_SCHEMAS}
      />

      {/* ── Banner Carousel ── */}
      <HomeBannerCarousel />

      {/* ── Hero Section ── */}
      <section className="relative overflow-hidden pt-24 pb-16 md:pb-24 hero-gradient-animated min-h-[90vh] flex flex-col justify-center">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_20%,hsl(260_85%_50%/0.2),transparent)] pointer-events-none" />

        <div className="container relative max-w-screen-2xl">
          {/* Trust Badges — dynamically driven by live stats */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-wrap justify-center gap-3 mb-10"
          >
            {trustBadges.map((badge, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
              >
                <Badge
                  variant="outline"
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold badge-glow ${badge.color}`}
                  style={{ animationDelay: `${i * 0.6}s` }}
                >
                  {badge.icon} {badge.label}
                </Badge>
              </motion.div>
            ))}
          </motion.div>

          {/* Headline */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-center mx-auto max-w-[820px] space-y-7"
          >
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white leading-[1.08]">
              Execute with{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-blue-400 to-indigo-300">
                precision.
              </span>
            </h1>
            <p className="text-lg md:text-xl text-white/60 leading-relaxed max-w-2xl mx-auto">
              The high-stakes study companion for serious Indian exam aspirants.
              Mock tests, AI-driven insights, and real-time rankings — all in
              one cockpit.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <Link href="/mock-tests">
                <Button
                  size="lg"
                  className="h-13 px-8 text-base font-bold shadow-2xl shadow-violet-900/50 bg-primary hover:bg-primary/90"
                  data-testid="btn-start-mock-test"
                >
                  Start Free Mock Test <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <a href="#" onClick={(e) => e.preventDefault()}>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-13 px-8 text-base font-bold border-white/20 text-white bg-white/5 hover:bg-white/10"
                  data-testid="btn-download-app"
                >
                  <Smartphone className="mr-2 h-5 w-5" /> Download App
                </Button>
              </a>
            </div>
          </motion.div>

          {/* Floating category cards */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-14 flex flex-wrap justify-center gap-4"
          >
            {FLOATING_CATEGORIES.map((cat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 + i * 0.1 }}
                className={`float-card float-card-delay-${i}`}
              >
                <Link href={`/exams/${cat.slug}`}>
                  <div
                    className={`flex items-center gap-3 px-5 py-3 rounded-xl bg-gradient-to-r ${cat.color} bg-opacity-80 border border-white/10 shadow-lg shadow-black/30 backdrop-blur-sm cursor-pointer hover:brightness-110 transition-all duration-150`}
                  >
                    <div className="h-8 w-8 rounded-lg bg-white/20 flex items-center justify-center text-white font-bold text-sm">
                      {cat.icon}
                    </div>
                    <span className="font-semibold text-white text-sm">
                      {cat.name}
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>

          {/* Live Animated Stats */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {statsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-28 w-full rounded-xl bg-white/10"
                  data-testid={`skeleton-stat-${i}`}
                />
              ))
            ) : stats ? (
              <>
                <AnimatedStatCard
                  icon={<Users className="h-5 w-5 text-blue-300" />}
                  value={stats.activeStudents}
                  label="Active Students"
                  delay={0}
                />
                <AnimatedStatCard
                  icon={<Target className="h-5 w-5 text-red-300" />}
                  value={stats.testsAttempted}
                  label="Tests Attempted"
                  delay={0.1}
                />
                <AnimatedStatCard
                  icon={<BookOpen className="h-5 w-5 text-emerald-300" />}
                  value={stats.totalQuestions}
                  label="Questions"
                  delay={0.2}
                />
                <AnimatedStatCard
                  icon={<Shield className="h-5 w-5 text-purple-300" />}
                  value={stats.premiumSubscribers}
                  label="Premium Subscribers"
                  delay={0.3}
                />
              </>
            ) : null}
          </div>
        </div>
      </section>

      {/* ── Trending Mock Tests ── */}
      <TrendingMockTests />

      {/* ── Testimonials ── */}
      <section className="py-24 bg-muted/20 border-y border-border/40">
        <div className="container max-w-screen-xl">
          <motion.div
            initial={{ opacity: 1, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold tracking-tight mb-2">
              What our aspirants say
            </h2>
            <p className="text-muted-foreground text-lg">
              Real results from real students who executed their dream.
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 1, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <TestimonialsCarousel />
          </motion.div>
        </div>
      </section>

      {/* ── App Screenshots ── */}
      <section className="py-24">
        <div className="container max-w-screen-xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 1, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5 }}
              className="space-y-6"
            >
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight leading-tight">
                Built for the exam hall,
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-400">
                  polished for every screen.
                </span>
              </h2>
              <p className="text-muted-foreground text-lg leading-relaxed">
                Timed mock tests that mirror real exam conditions. A live
                dashboard tracking your every metric. AI telemetry surfacing
                your weak zones before the exam does.
              </p>
              <ul className="space-y-4">
                {[
                  "Timed MCQ interface with mark-for-review",
                  "Subject-wise accuracy charts and weak area detection",
                  "AI recommendations updated after every test",
                  "Leaderboard rankings updated in real time",
                ].map((item, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 text-sm font-medium"
                  >
                    <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link href="/register">
                <Button
                  size="lg"
                  className="font-bold"
                  data-testid="btn-get-started-screenshots"
                >
                  Get Started Free <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </motion.div>
            <motion.div
              initial={{ opacity: 1, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5 }}
            >
              <ScreenshotsCarousel />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Categories Section ── */}
      <section className="py-24 bg-muted/30 border-y border-border/40">
        <div className="container max-w-screen-2xl">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 mb-10">
            <div>
              <h2 className="text-3xl font-bold tracking-tight mb-2">
                Exam Categories
              </h2>
              <p className="text-muted-foreground text-lg">
                Targeted preparation material for India's toughest competitive
                exams.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <ExamSearchBar
                value={categorySearch}
                onChange={setCategorySearch}
                placeholder="Search categories..."
                size="sm"
                className="w-56"
                data-testid="input-search-categories"
              />
              <Link
                href={
                  categorySearch.trim()
                    ? `/exams?q=${encodeURIComponent(categorySearch)}`
                    : "/exams"
                }
              >
                <Button
                  variant="ghost"
                  className="hidden sm:flex whitespace-nowrap"
                  data-testid="btn-view-all-categories"
                >
                  View All <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          <motion.div
            key={categorySearch}
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {categoriesLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-40 w-full rounded-xl"
                  data-testid={`skeleton-category-${i}`}
                />
              ))
            ) : Array.isArray(filteredCats) && filteredCats.length > 0 ? (
              filteredCats.map((cat) => (
                <motion.div
                  key={cat.id}
                  variants={itemVariants}
                  whileHover={{ scale: 1.03 }}
                  transition={{ duration: 0.15 }}
                >
                  <Link href={`/exams/${cat.slug}`}>
                    <Card
                      className="group hover:shadow-lg transition-all duration-200 cursor-pointer glass-card border-border/50 hover:border-primary/50 hover:shadow-primary/10"
                      data-testid={`card-category-${cat.slug}`}
                    >
                      <CardHeader className="p-6 pb-4">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0 group-hover:bg-primary/20 transition-colors">
                            <CategoryIcon
                              name={cat.icon}
                              fallback={cat.name.charAt(0)}
                              className="h-6 w-6"
                            />
                          </div>
                          <div className="min-w-0">
                            <CardTitle className="text-lg line-clamp-1">
                              {cat.name}
                            </CardTitle>
                            <CardDescription className="mt-1 flex gap-2 text-xs font-medium">
                              <span>{cat.testsCount} Tests</span>
                              <span className="text-border">•</span>
                              <span>
                                {(cat?.questionsCount ?? 0).toLocaleString()} Qs
                              </span>
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="px-6 pb-5">
                        {/* Question count progress bar for visual density */}
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                            <span>Question bank</span>
                            <span className="text-primary font-bold">
                              {(cat?.questionsCount ?? 0).toLocaleString()}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-muted/40 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              whileInView={{
                                width: `${Math.min((cat.questionsCount / 500) * 100, 100)}%`,
                              }}
                              viewport={{ once: true }}
                              transition={{ duration: 0.8, ease: "easeOut" }}
                              className="h-full rounded-full bg-gradient-to-r from-primary/80 to-blue-400/80"
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))
            ) : categorySearch.trim() ? (
              <div className="col-span-4 py-12 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
                <Activity className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
                <p className="font-semibold text-foreground">
                  No results for "{categorySearch}"
                </p>
                <Link href={`/exams?q=${encodeURIComponent(categorySearch)}`}>
                  <Button variant="link" className="mt-1 text-sm text-primary">
                    Search in all exams
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="col-span-4 py-16 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
                <BookOpen className="h-10 w-10 text-muted-foreground/30 mx-auto mb-4" />
                <p className="font-semibold text-foreground">
                  No categories yet
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Check back soon — we're adding new exam categories.
                </p>
              </div>
            )}
          </motion.div>

          <div className="mt-8 text-center sm:hidden">
            <Link href="/exams">
              <Button
                variant="outline"
                className="w-full"
                data-testid="btn-view-all-categories-mobile"
              >
                View All Categories
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Recent PYQs ── */}
      <RecentPYQs />

      {/* ── Leaderboard Preview — enhanced ── */}
      <section className="py-24">
        <div className="container max-w-4xl">
          <motion.div
            initial={{ opacity: 1, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <div className="flex items-center justify-center gap-2 mb-3">
              <Trophy className="h-5 w-5 text-amber-500" />
              <span className="text-xs font-bold uppercase tracking-widest text-amber-500">
                Live Rankings
              </span>
            </div>
            <h2 className="text-3xl font-bold tracking-tight mb-2">
              Global Leaderboard
            </h2>
            <p className="text-muted-foreground text-lg">
              Top performers executing with maximum precision.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 1, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card className="glass-card border-border/50 shadow-xl overflow-hidden">
              {/* Column headers */}
              <div className="px-4 py-2.5 bg-muted/30 border-b border-border/30 grid grid-cols-[2rem_1fr_auto_auto] gap-4 items-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground text-center">
                  #
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Student
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground text-center hidden sm:block">
                  Accuracy
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground text-right">
                  XP Score
                </span>
              </div>

              <div className="divide-y divide-border/30">
                {leaderboardLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="p-4">
                      <Skeleton
                        className="h-12 w-full"
                        data-testid={`skeleton-leaderboard-${i}`}
                      />
                    </div>
                  ))
                ) : (Array.isArray(leaderboard) ? leaderboard.length : 0) ? (
                  (Array.isArray(leaderboard) ? leaderboard : []).map(
                    (entry, idx) => {
                      const rankChange = entry.rankChange ?? null;
                      return (
                        <motion.div
                          key={entry.userId}
                          initial={{ opacity: 1, x: -12 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.35, delay: idx * 0.06 }}
                          className={`grid grid-cols-[2rem_1fr_auto_auto] gap-4 items-center p-4 transition-colors hover:bg-muted/10 ${idx === 0 ? "bg-amber-500/5" : ""}`}
                          data-testid={`row-leaderboard-${entry.userId}`}
                        >
                          {/* Rank */}
                          <div className="flex flex-col items-center gap-0.5">
                            <span
                              className={`font-bold text-base leading-none ${idx === 0 ? "text-amber-500" : idx === 1 ? "text-slate-400" : idx === 2 ? "text-amber-700" : "text-muted-foreground"}`}
                            >
                              {idx + 1}
                            </span>
                            {rankChange !== null && (
                              <span
                                className={`text-[9px] font-bold flex items-center gap-0.5 ${rankChange > 0 ? "text-emerald-500" : rankChange < 0 ? "text-red-500" : "text-muted-foreground/50"}`}
                              >
                                {rankChange > 0 ? (
                                  <ArrowUp className="h-2.5 w-2.5" />
                                ) : rankChange < 0 ? (
                                  <ArrowDown className="h-2.5 w-2.5" />
                                ) : (
                                  <Minus className="h-2.5 w-2.5" />
                                )}
                                {Math.abs(rankChange) > 0
                                  ? Math.abs(rankChange)
                                  : "—"}
                              </span>
                            )}
                          </div>

                          {/* Student info */}
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar
                              className={`h-9 w-9 border-2 shrink-0 ${idx === 0 ? "border-amber-500" : idx === 1 ? "border-slate-400/40" : idx === 2 ? "border-amber-700/40" : "border-transparent"}`}
                            >
                              <AvatarFallback
                                className={
                                  idx === 0
                                    ? "bg-amber-500/15 text-amber-500 font-bold"
                                    : ""
                                }
                              >
                                {entry.displayName?.charAt(0) || "U"}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <div className="font-semibold flex items-center gap-1.5 text-sm">
                                <span className="truncate">
                                  {entry.displayName}
                                </span>
                                {entry.isPremium && (
                                  <Crown className="h-3 w-3 text-amber-500 shrink-0" />
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                <span>{entry.testsAttempted} tests</span>
                                {(entry.streak ?? 0) > 0 && (
                                  <span className="flex items-center gap-0.5 text-orange-400 font-semibold">
                                    <Flame className="h-2.5 w-2.5" />{" "}
                                    {entry.streak}d
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Accuracy */}
                          <div className="hidden sm:flex flex-col items-center gap-1">
                            <span className="text-xs font-bold text-foreground/80">
                              {entry.accuracy.toFixed(0)}%
                            </span>
                            <div className="w-12 h-1.5 rounded-full bg-muted/40 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-primary to-blue-400"
                                style={{
                                  width: `${Math.min(entry.accuracy, 100)}%`,
                                }}
                              />
                            </div>
                          </div>

                          {/* XP */}
                          <div className="text-right">
                            <div className="font-bold text-primary text-sm">
                              {(entry?.xp ?? 0).toLocaleString()}
                            </div>
                            <div className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                              XP
                            </div>
                          </div>
                        </motion.div>
                      );
                    },
                  )
                ) : (
                  <div className="p-12 text-center">
                    <Trophy className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="font-semibold text-foreground">
                      No rankings yet
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Be the first to complete a mock test and claim the top
                      spot.
                    </p>
                    <Link href="/mock-tests" className="mt-4 inline-block">
                      <Button size="sm" variant="outline">
                        Take a Mock Test
                      </Button>
                    </Link>
                  </div>
                )}
              </div>

              <div className="p-4 bg-muted/20 border-t border-border/30 flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <ArrowUp className="h-3 w-3 text-emerald-500" /> Rank
                    improved
                  </span>
                  <span className="flex items-center gap-1">
                    <Flame className="h-3 w-3 text-orange-400" /> Active streak
                  </span>
                </div>
                <Link href="/leaderboard">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-sm font-semibold gap-2"
                    data-testid="btn-view-full-leaderboard"
                  >
                    Full Rankings <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* ── Quick Stats Bar ── */}
      {stats && (
        <section className="py-10 bg-muted/20 border-y border-border/30">
          <div className="container max-w-screen-2xl">
            <motion.div
              initial={{ opacity: 1, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center"
            >
              {[
                {
                  icon: <Users className="h-4 w-4 text-blue-400" />,
                  value: (stats?.totalUsers ?? 0).toLocaleString(),
                  label: "Registered Users",
                },
                {
                  icon: <BarChart3 className="h-4 w-4 text-violet-400" />,
                  value: (stats?.totalTests ?? 0).toLocaleString(),
                  label: "Total Tests",
                },
                {
                  icon: <BookOpen className="h-4 w-4 text-emerald-400" />,
                  value: (stats?.totalQuestions ?? 0).toLocaleString(),
                  label: "Question Bank",
                },
                {
                  icon: <Award className="h-4 w-4 text-amber-400" />,
                  value: (stats?.totalPremiumUsers ?? 0).toLocaleString(),
                  label: "Premium Users",
                },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 1, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                >
                  <div className="flex items-center justify-center gap-2 mb-1">
                    {item.icon}
                    <span className="text-xl font-bold tracking-tight">
                      {item.value}
                    </span>
                  </div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">
                    {item.label}
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>
      )}

      {/* ── Pricing Preview ── */}
      <section className="py-24 bg-muted/30 border-t border-border/40">
        <div className="container max-w-screen-2xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4">
              Unlock Premium Arsenal
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              Get access to comprehensive mock tests, detailed analytics, and
              AI-driven insights.
            </p>
          </div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto"
          >
            {plansLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-[400px] w-full rounded-xl"
                  data-testid={`skeleton-plan-${i}`}
                />
              ))
            ) : Array.isArray(plans) && plans.length > 0 ? (
              plans.slice(0, 3).map((plan) => (
                <motion.div
                  key={plan.id}
                  variants={itemVariants}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.15 }}
                >
                  <Card
                    className={`group hover:shadow-xl transition-all duration-200 relative h-full flex flex-col glass-card ${
                      plan.isPopular
                        ? "border-primary shadow-lg shadow-primary/10"
                        : "border-border/50 hover:border-primary/30"
                    }`}
                    data-testid={`card-plan-${plan.id}`}
                  >
                    {plan.isPopular && (
                      <div className="absolute -top-3 left-0 right-0 flex justify-center">
                        <Badge className="bg-primary text-primary-foreground font-semibold px-3 py-1 shadow-sm uppercase tracking-wider text-[10px]">
                          Most Popular
                        </Badge>
                      </div>
                    )}

                    <CardHeader>
                      <CardTitle className="text-xl">{plan.name}</CardTitle>
                      <CardDescription>{plan.description}</CardDescription>
                    </CardHeader>

                    <CardContent className="flex-1">
                      <div className="mb-6">
                        <span className="text-4xl font-bold">
                          ₹{plan.price}
                        </span>

                        {plan.originalPrice && (
                          <span className="text-muted-foreground line-through ml-2">
                            ₹{plan.originalPrice}
                          </span>
                        )}

                        <span className="text-sm text-muted-foreground block mt-1 uppercase tracking-wider font-semibold text-[10px]">
                          for {plan.duration} days
                        </span>
                      </div>

                      <ul className="space-y-3">
                        {plan.features.map((feature, j) => (
                          <li
                            key={j}
                            className="flex items-start text-sm font-medium text-muted-foreground"
                          >
                            <CheckCircle2 className="h-4 w-4 text-primary mr-2 mt-0.5 shrink-0" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>

                    <CardFooter>
                      <Link href="/pricing" className="w-full">
                        <Button
                          className="w-full font-bold"
                          variant={plan.isPopular ? "default" : "secondary"}
                        >
                          Choose Plan
                        </Button>
                      </Link>
                    </CardFooter>
                  </Card>
                </motion.div>
              ))
            ) : (
              <div className="col-span-3 py-16 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
                <Lock className="h-10 w-10 text-muted-foreground/30 mx-auto mb-4" />

                <p className="font-semibold text-foreground">
                  Plans coming soon
                </p>

                <p className="text-sm text-muted-foreground mt-1">
                  Premium plans will be available shortly.
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="py-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,hsl(260_85%_50%/0.08),transparent)] pointer-events-none" />
        <div className="container max-w-3xl text-center relative">
          <motion.div
            initial={{ opacity: 1, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-4xl font-bold tracking-tight mb-6">
              Ready to execute?
            </h2>
            <p className="text-xl text-muted-foreground mb-10">
              Join thousands of serious aspirants achieving their goals with
              ExamAI.
            </p>
            <Link href="/register">
              <Button
                size="lg"
                className="h-14 px-10 text-lg font-bold shadow-xl shadow-primary/20"
                data-testid="btn-final-cta"
              >
                Create Free Account <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
