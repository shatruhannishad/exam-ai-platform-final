import { useParams, Link, useLocation } from "wouter";
import { PageMeta } from "@/components/PageMeta";
import { useAuth } from "@/lib/auth-context";
import {
  useListUserResults,
  getListUserResultsQueryKey,
  useGetMockTest,
  getGetMockTestQueryKey,
} from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { UpgradePrompt } from "@/components/UpgradePrompt";
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import {
  Trophy, Clock, Target, ArrowLeft, BrainCircuit,
  CheckCircle2, XCircle, MinusCircle, Crosshair,
  Lightbulb, Sparkles, Zap, TrendingUp, LogIn,
  ChevronDown, ChevronUp, BookOpen, RotateCcw,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { AchievementPopup, consumeAchievementPopup, type AchievementPopupPayload } from "@/components/AchievementPopup";
import AiDoubtChat from "@/components/AiDoubtChat";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

const AI_TIPS = [
  "Focus on weak subjects — allocate 60% of study time to topics where accuracy is below 50%.",
  "Practice timed mini-tests to build speed — aim for no more than 90 seconds per question.",
  "Review each wrong answer immediately after the test to avoid reinforcing incorrect patterns.",
  "Space revision using the Leitner system: revisit difficult topics every 2 days, easier ones weekly.",
  "Target skipped questions first in your next attempt — they often yield the easiest score gains.",
];

type ReviewFilter = "all" | "correct" | "wrong" | "skipped";

export default function Result() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [popupPayload, setPopupPayload] = useState<AchievementPopupPayload | null>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("all");
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(null);

  const { data: results, isLoading, error } = useListUserResults(user?.uid || 'demo-user', undefined, {
    query: { enabled: !!user, queryKey: getListUserResultsQueryKey(user?.uid || 'demo-user') }
  });

  const result = results?.find(r => r.id === id);
  const errorStatus = (error as { status?: number } | null)?.status;

  // Fetch the mock test for question-by-question review
  const { data: mockTest } = useGetMockTest(result?.mockTestId || '', {
    query: {
      enabled: !!result?.mockTestId,
      queryKey: getGetMockTestQueryKey(result?.mockTestId || ''),
    },
  });

  useEffect(() => {
    if (id && result) {
      const payload = consumeAchievementPopup(id);
      if (payload) setPopupPayload(payload);
    }
  }, [id, result]);

  const xpGained = result ? Math.floor(result.score * 10) : 0;

  if (isLoading) {
    return (
      <div className="container max-w-screen-xl py-12 space-y-6">
        <Skeleton className="h-10 w-[300px]" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-[500px] md:col-span-1 rounded-xl glass-card" />
          <Skeleton className="h-[500px] md:col-span-2 rounded-xl glass-card" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container max-w-screen-xl py-24 flex flex-col items-center justify-center text-center">
        <div className="h-20 w-20 bg-muted rounded-2xl flex items-center justify-center mb-6">
          <LogIn className="h-10 w-10 text-muted-foreground/50" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight mb-2">Sign In Required</h1>
        <p className="text-muted-foreground text-lg mb-8 max-w-md">You need to be signed in to view your test results.</p>
        <Button size="lg" className="font-bold tracking-widest uppercase text-xs h-12 px-8 shadow-md" onClick={() => setLocation('/login')}>
          Sign In
        </Button>
      </div>
    );
  }

  if (errorStatus === 401) {
    return (
      <div className="container max-w-screen-xl py-24 flex flex-col items-center justify-center text-center">
        <div className="h-20 w-20 bg-muted rounded-2xl flex items-center justify-center mb-6">
          <LogIn className="h-10 w-10 text-muted-foreground/50" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight mb-2">Session Expired</h1>
        <p className="text-muted-foreground text-lg mb-8 max-w-md">Your session has expired. Please sign in again.</p>
        <Button size="lg" className="font-bold tracking-widest uppercase text-xs h-12 px-8 shadow-md" onClick={() => setLocation('/login')}>
          Sign In Again
        </Button>
      </div>
    );
  }

  if (errorStatus === 403) {
    return (
      <div className="container max-w-screen-xl py-24 flex flex-col items-center justify-center">
        <UpgradePrompt feature="premium-test-results" className="w-full max-w-md" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="container max-w-screen-xl py-24 flex flex-col items-center justify-center text-center">
        <div className="h-20 w-20 bg-muted rounded-2xl flex items-center justify-center mb-6">
          <Crosshair className="h-10 w-10 text-muted-foreground/50" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight mb-2">Result Not Found</h1>
        <p className="text-muted-foreground text-lg mb-8 max-w-md">The result you are looking for does not exist or has been removed.</p>
        <Link href="/dashboard">
          <Button size="lg" className="font-bold tracking-widest uppercase text-xs h-12 px-8 shadow-md">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  // ─── Derived values ─────────────────────────────────────────────────────────

  const pieData = [
    { name: 'Correct', value: result.correct, color: 'hsl(var(--primary))' },
    { name: 'Wrong', value: result.wrong, color: 'hsl(var(--destructive))' },
    { name: 'Skipped', value: result.skipped, color: 'hsl(var(--muted-foreground))' },
  ];

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  const timeSpentData = result.timeSpentPerSubject && result.timeSpentPerSubject.length > 0
    ? result.timeSpentPerSubject : null;

  const scorePercent = Math.round((result.score / result.totalQuestions) * 100);
  const rankPercentile = result.rank ? Math.max(1, 100 - Math.round((result.rank / 1000) * 100)) : null;

  // Build question-by-question review
  // `answers` is stored in the DB but not included in the QuizResult OpenAPI schema
  const userAnswers = ((result as unknown as Record<string, unknown>).answers as (number | null)[] | null) ?? [];
  const questionReview = mockTest?.questions.map((q, i) => {
    const userAnswer = userAnswers[i] ?? null;
    const isCorrect = userAnswer !== null && userAnswer === q.correctAnswer;
    const isSkipped = userAnswer === null;
    const isWrong = !isSkipped && !isCorrect;
    return { ...q, userAnswer, isCorrect, isSkipped, isWrong, index: i };
  }) ?? null;

  const filteredReview = questionReview?.filter(q => {
    if (reviewFilter === "correct") return q.isCorrect;
    if (reviewFilter === "wrong") return q.isWrong;
    if (reviewFilter === "skipped") return q.isSkipped;
    return true;
  }) ?? [];

  const reviewCounts = questionReview
    ? {
        correct: questionReview.filter(q => q.isCorrect).length,
        wrong: questionReview.filter(q => q.isWrong).length,
        skipped: questionReview.filter(q => q.isSkipped).length,
      }
    : null;

  return (
    <div className="container max-w-screen-xl py-8 space-y-8">
      <PageMeta
        title="Test Result"
        description="View your detailed mock test result — score breakdown, subject-wise accuracy, weak topics, and AI insights on ExamAI."
      />
      <AchievementPopup payload={popupPayload} onClose={() => setPopupPayload(null)} />

      {/* ─── Page header ─── */}
      <div>
        <Link href="/dashboard" className="text-muted-foreground hover:text-primary flex items-center gap-2 text-xs font-bold uppercase tracking-widest mb-6 w-fit transition-colors" data-testid="link-back-dashboard">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <Badge variant="outline" className="mb-3 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">
          Result Analysis
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase line-clamp-1">{result.mockTestTitle}</h1>
      </div>

      {/* ─── Score overview + analytics ─── */}
      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Score circle card */}
        <motion.div variants={itemVariants}>
          <Card className="flex flex-col border-border/50 bg-card/40 backdrop-blur-sm shadow-xl glass-card h-full">
            <CardHeader className="text-center pb-2 bg-muted/5 border-b border-border/30">
              <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Score</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col items-center justify-center space-y-6 py-8">
              <div className="relative">
                <svg viewBox="0 0 100 100" className="w-48 h-48 drop-shadow-xl">
                  <circle cx="50" cy="50" r="44" fill="none" stroke="hsl(var(--muted))" strokeWidth="6" />
                  <motion.circle
                    cx="50" cy="50" r="44" fill="none"
                    stroke="hsl(var(--primary))"
                    strokeWidth="8"
                    strokeLinecap="round"
                    transform="rotate(-90 50 50)"
                    initial={{ strokeDasharray: "0 277" }}
                    animate={{ strokeDasharray: `${(result.score / result.totalQuestions) * 277} 277` }}
                    transition={{ duration: 1.2, delay: 0.3, ease: "easeOut" }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className="text-5xl font-black text-foreground font-mono tracking-tighter">{result.score}</span>
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest border-t border-border/50 mt-2 pt-2 px-4">/ {result.totalQuestions}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 w-full">
                <div className="bg-card rounded-xl p-3 text-center border border-border/50 shadow-inner">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center justify-center gap-1 mb-1.5">
                    <Target className="h-3 w-3 text-blue-500" /> Accuracy
                  </div>
                  <div className="text-2xl font-black font-mono">{result.accuracy.toFixed(1)}%</div>
                </div>
                <div className="bg-card rounded-xl p-3 text-center border border-border/50 shadow-inner">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center justify-center gap-1 mb-1.5">
                    <Clock className="h-3 w-3 text-orange-500" /> Duration
                  </div>
                  <div className="text-xl font-black font-mono leading-relaxed">{formatTime(result.timeTaken)}</div>
                </div>
              </div>

              {/* Score % bar */}
              <div className="w-full space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  <span>Score %</span>
                  <span className={scorePercent >= 70 ? "text-emerald-400" : scorePercent >= 50 ? "text-amber-400" : "text-destructive"}>{scorePercent}%</span>
                </div>
                <div className="h-2 bg-border/30 rounded-full overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full ${scorePercent >= 70 ? 'bg-emerald-500' : scorePercent >= 50 ? 'bg-amber-500' : 'bg-destructive'}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${scorePercent}%` }}
                    transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
                  />
                </div>
              </div>

              {/* XP gained */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5, type: "spring" }}
                className="w-full bg-amber-500/10 border border-amber-500/25 rounded-xl p-3 flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-amber-400" />
                  <span className="text-xs font-black uppercase tracking-widest text-amber-400/80">XP Gained</span>
                </div>
                <span className="font-black text-xl text-amber-400 font-mono">+{xpGained}</span>
              </motion.div>

              {result.rank && (
                <div className="bg-amber-500/10 text-amber-500 border border-amber-500/30 w-full rounded-xl p-3 text-center flex items-center justify-center gap-3 shadow-inner">
                  <Trophy className="h-5 w-5" />
                  <div>
                    <span className="font-black text-lg uppercase tracking-wider font-mono">Rank #{result.rank}</span>
                    {rankPercentile && (
                      <p className="text-[10px] font-bold text-amber-400/70 uppercase tracking-widest mt-0.5">Top {rankPercentile}%</p>
                    )}
                  </div>
                </div>
              )}

              {result.rank && result.rank <= 10 && (
                <div className="w-full bg-primary/10 border border-primary/25 rounded-xl p-3 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <span className="text-xs font-bold text-primary">Elite — Top 10 globally</span>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Breakdown charts */}
        <motion.div variants={itemVariants} className="md:col-span-2 space-y-5 flex flex-col">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: "Correct", value: result.correct, color: "text-primary", bg: "bg-primary/5 hover:bg-primary/10", border: "border-primary/20", icon: <CheckCircle2 className="h-10 w-10 text-primary/25" /> },
              { label: "Wrong", value: result.wrong, color: "text-destructive", bg: "bg-destructive/5 hover:bg-destructive/10", border: "border-destructive/20", icon: <XCircle className="h-10 w-10 text-destructive/25" /> },
              { label: "Skipped", value: result.skipped, color: "text-muted-foreground", bg: "bg-muted/20 hover:bg-muted/30", border: "border-border/30", icon: <MinusCircle className="h-10 w-10 text-muted-foreground/25" /> },
            ].map(stat => (
              <Card key={stat.label} className={`border ${stat.border} ${stat.bg} glass-card shadow-sm transition-colors overflow-hidden`}>
                <CardContent className="p-5 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">{stat.label}</p>
                    <p className={`text-4xl font-black font-mono ${stat.color}`}>{stat.value}</p>
                  </div>
                  {stat.icon}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 flex-1 min-h-[320px]">
            <Card className="flex flex-col glass-card border-border/50 shadow-md">
              <CardHeader className="bg-muted/5 border-b border-border/30 py-3 px-5">
                <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Outcome Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 p-5 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%" cy="50%"
                      innerRadius={65} outerRadius={95}
                      paddingAngle={4} dataKey="value" stroke="none"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontWeight: 'bold' }}
                      itemStyle={{ color: 'hsl(var(--foreground))', fontWeight: 'bold' }}
                      formatter={(value) => [`${value} questions`, '']}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-4 text-[10px] font-bold uppercase tracking-widest">
                  {pieData.map(entry => (
                    <div key={entry.name} className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: entry.color }} />
                      <span className="text-muted-foreground">{entry.name}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="flex flex-col glass-card border-border/50 shadow-md">
              <CardHeader className="bg-muted/5 border-b border-border/30 py-3 px-5">
                <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Subject Accuracy</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 p-5">
                {result.subjectWise && result.subjectWise.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={result.subjectWise} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" opacity={0.4} />
                      <XAxis type="number" hide domain={[0, 100]} />
                      <YAxis dataKey="subject" type="category" axisLine={false} tickLine={false} width={88} tick={{ fill: 'hsl(var(--foreground))', fontSize: 10, fontWeight: 700 }} />
                      <Tooltip
                        cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontWeight: 'bold' }}
                        formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Accuracy']}
                      />
                      <Bar dataKey="accuracy" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={22} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                    <Crosshair className="h-8 w-8 mb-2 opacity-20" />
                    <span className="text-xs font-bold uppercase tracking-widest">No subject data</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </motion.div>

      {/* ─── Performance summary bar ─── */}
      <motion.div variants={itemVariants} initial="hidden" animate="visible">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Score %", value: `${scorePercent}%`, color: scorePercent >= 70 ? "text-emerald-400" : scorePercent >= 50 ? "text-amber-400" : "text-destructive", icon: <Target className="h-4 w-4" /> },
            { label: "XP Earned", value: `+${xpGained}`, color: "text-amber-400", icon: <Zap className="h-4 w-4" /> },
            { label: "Time Used", value: formatTime(result.timeTaken), color: "text-blue-400", icon: <Clock className="h-4 w-4" /> },
            { label: "Rank", value: result.rank ? `#${result.rank}` : "—", color: "text-primary", icon: <Trophy className="h-4 w-4" /> },
          ].map((stat) => (
            <div key={stat.label} className="flex items-center gap-3 bg-muted/20 border border-border/30 rounded-xl p-4">
              <div className={`${stat.color} opacity-70`}>{stat.icon}</div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{stat.label}</p>
                <p className={`text-xl font-black font-mono ${stat.color}`}>{stat.value}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* ─── Time spent per subject ─── */}
      {timeSpentData && (
        <motion.div variants={itemVariants} initial="hidden" animate="visible">
          <Card className="glass-card border-border/50 shadow-md">
            <CardHeader className="bg-muted/5 border-b border-border/30">
              <CardTitle className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                <Clock className="h-4 w-4" /> Time Spent Per Subject
              </CardTitle>
              <CardDescription className="font-medium text-muted-foreground/70">Seconds allocated to each subject during the exam</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={timeSpentData} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" opacity={0.4} />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} tickFormatter={(v) => `${Math.floor(v / 60)}m`} />
                    <YAxis dataKey="subject" type="category" axisLine={false} tickLine={false} width={100} tick={{ fill: 'hsl(var(--foreground))', fontSize: 10, fontWeight: 700 }} />
                    <Tooltip
                      cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontWeight: 'bold' }}
                      formatter={(value) => {
                        const secs = Number(value);
                        const m = Math.floor(secs / 60);
                        const s = secs % 60;
                        return [`${m}m ${s}s`, 'Time Spent'];
                      }}
                    />
                    <Bar dataKey="timeSpent" fill="hsl(var(--primary) / 0.7)" radius={[0, 4, 4, 0]} barSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {timeSpentData.map(item => (
                  <div key={item.subject} className="bg-card border border-border/50 rounded-lg p-3 text-center">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1 truncate">{item.subject}</div>
                    <div className="text-lg font-black font-mono text-foreground">{formatTime(item.timeSpent)}</div>
                    <div className="text-[10px] text-muted-foreground/60 mt-0.5">
                      {item.timeSpent > 0 ? `~${Math.round(item.timeSpent / (result.subjectWise?.find(s => s.subject === item.subject)?.total || 1))}s/q` : '—'}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ─── Question-by-question review ─── */}
      {questionReview && questionReview.length > 0 && (
        <motion.div variants={itemVariants} initial="hidden" animate="visible">
          <Card className="glass-card border-border/50 shadow-md">
            <CardHeader className="bg-muted/5 border-b border-border/30">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <CardTitle className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  <BookOpen className="h-4 w-4" /> Question Review
                </CardTitle>
                {reviewCounts && (
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
                    <span className="text-emerald-400">{reviewCounts.correct} correct</span>
                    <span className="text-muted-foreground/30">·</span>
                    <span className="text-destructive">{reviewCounts.wrong} wrong</span>
                    <span className="text-muted-foreground/30">·</span>
                    <span className="text-muted-foreground">{reviewCounts.skipped} skipped</span>
                  </div>
                )}
              </div>
              <CardDescription className="font-medium text-muted-foreground/70 mt-1">
                Review each question with your answer and the correct answer
              </CardDescription>

              {/* Filter tabs */}
              <div className="flex gap-2 mt-3 flex-wrap">
                {(["all", "correct", "wrong", "skipped"] as ReviewFilter[]).map(filter => {
                  const count = filter === "all"
                    ? questionReview.length
                    : filter === "correct" ? reviewCounts?.correct
                    : filter === "wrong" ? reviewCounts?.wrong
                    : reviewCounts?.skipped;
                  return (
                    <button
                      key={filter}
                      onClick={() => { setReviewFilter(filter); setExpandedQuestion(null); }}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest border transition-colors ${
                        reviewFilter === filter
                          ? filter === "correct" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/40"
                            : filter === "wrong" ? "bg-destructive/15 text-destructive border-destructive/40"
                            : filter === "skipped" ? "bg-muted/30 text-muted-foreground border-border/50"
                            : "bg-primary text-primary-foreground border-primary"
                          : "bg-card border-border/40 text-muted-foreground hover:bg-muted/30"
                      }`}
                    >
                      {filter} <span className="ml-1 opacity-70">({count ?? 0})</span>
                    </button>
                  );
                })}
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="divide-y divide-border/30">
                {filteredReview.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground">
                    <Crosshair className="h-8 w-8 mx-auto mb-2 opacity-20" />
                    <p className="text-sm font-bold uppercase tracking-widest">No questions in this category</p>
                  </div>
                ) : (
                  filteredReview.map((q) => {
                    const isExpanded = expandedQuestion === q.index;
                    return (
                      <div key={q.index} className="transition-colors hover:bg-muted/10">
                        {/* Question row — click to expand */}
                        <button
                          className="w-full flex items-start gap-3 p-4 md:p-5 text-left"
                          onClick={() => setExpandedQuestion(isExpanded ? null : q.index)}
                        >
                          {/* Q number */}
                          <span className="shrink-0 w-7 h-7 rounded-md bg-muted/30 border border-border/40 flex items-center justify-center text-[10px] font-black font-mono text-muted-foreground mt-0.5">
                            {q.index + 1}
                          </span>

                          {/* Status icon */}
                          <span className="shrink-0 mt-0.5">
                            {q.isCorrect && <CheckCircle2 className="h-5 w-5 text-emerald-400" />}
                            {q.isWrong && <XCircle className="h-5 w-5 text-destructive" />}
                            {q.isSkipped && <MinusCircle className="h-5 w-5 text-muted-foreground/50" />}
                          </span>

                          {/* Question text */}
                          <span className={`flex-1 text-sm font-medium leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>
                            {q.text}
                          </span>

                          {/* Status badge */}
                          <span className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest border hidden sm:inline-flex items-center ${
                            q.isCorrect ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
                            : q.isWrong ? 'text-destructive bg-destructive/10 border-destructive/25'
                            : 'text-muted-foreground bg-muted/20 border-border/30'
                          }`}>
                            {q.isCorrect ? 'Correct' : q.isWrong ? 'Wrong' : 'Skipped'}
                          </span>

                          <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 mt-0.5 ${isExpanded ? 'rotate-180' : ''}`} />
                        </button>

                        {/* Expanded detail */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2, ease: "easeInOut" }}
                              className="overflow-hidden"
                            >
                              <div className="px-4 md:px-5 pb-5 space-y-3 pl-[4.5rem]">
                                {q.options.map((opt, oi) => {
                                  const isUserChoice = q.userAnswer === oi;
                                  const isCorrectOpt = q.correctAnswer === oi;
                                  return (
                                    <div
                                      key={oi}
                                      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm font-medium transition-colors ${
                                        isCorrectOpt
                                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                          : isUserChoice && !isCorrectOpt
                                            ? 'bg-destructive/10 border-destructive/30 text-destructive/80'
                                            : 'bg-card border-border/30 text-muted-foreground'
                                      }`}
                                    >
                                      <span className="shrink-0 w-5 h-5 rounded-full border flex items-center justify-center text-[10px] font-black font-mono mt-0.5 border-current">
                                        {String.fromCharCode(65 + oi)}
                                      </span>
                                      <span className="flex-1">{opt}</span>
                                      <span className="shrink-0 flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest">
                                        {isCorrectOpt && <CheckCircle2 className="h-3.5 w-3.5" />}
                                        {isUserChoice && !isCorrectOpt && <XCircle className="h-3.5 w-3.5" />}
                                        {isCorrectOpt && "Correct"}
                                        {isUserChoice && !isCorrectOpt && "Your Answer"}
                                      </span>
                                    </div>
                                  );
                                })}

                                {q.isSkipped && (
                                  <p className="text-xs text-muted-foreground font-medium italic mt-1">
                                    You did not answer this question.
                                  </p>
                                )}

                                {(q as { explanation?: string }).explanation && (
                                  <div className="mt-3 p-3 bg-indigo-500/5 border border-indigo-500/20 rounded-lg">
                                    <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 mb-1.5 flex items-center gap-1.5">
                                      <Lightbulb className="h-3 w-3" /> Explanation
                                    </p>
                                    <p className="text-sm text-foreground/80 leading-relaxed">
                                      {(q as { explanation?: string }).explanation}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ─── AI Improvement Tips ─── */}
      <motion.div variants={itemVariants} initial="hidden" animate="visible">
        <Card className="border-indigo-500/20 bg-indigo-500/5 glass-card shadow-md">
          <CardHeader className="border-b border-indigo-500/10">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-indigo-400 text-sm font-bold uppercase tracking-widest">
                <BrainCircuit className="h-5 w-5" /> AI Improvement Tips
              </CardTitle>
              <Badge variant="outline" className="text-[9px] font-bold uppercase tracking-widest border-indigo-500/30 text-indigo-400 bg-indigo-500/10 flex items-center gap-1">
                <Sparkles className="h-2.5 w-2.5" /> Personalized Tips Coming Soon
              </Badge>
            </div>
            <CardDescription className="font-medium text-indigo-400/60 mt-1">
              General strategies based on your performance profile.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-3">
            {AI_TIPS.map((tip, i) => (
              <div key={i} className="flex items-start gap-3 p-4 bg-indigo-500/5 border border-indigo-500/15 rounded-xl">
                <Lightbulb className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-foreground/80 leading-relaxed">{tip}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </motion.div>

      {/* ─── Weak topics ─── */}
      {result.weakTopics && result.weakTopics.length > 0 && (
        <motion.div variants={itemVariants} initial="hidden" animate="visible">
          <Card className="border-red-500/20 bg-red-500/5 glass-card shadow-md">
            <CardHeader className="border-b border-red-500/10">
              <CardTitle className="flex items-center gap-2 text-red-500 text-sm font-bold uppercase tracking-widest">
                <BrainCircuit className="h-5 w-5" /> Weak Topics Identified
              </CardTitle>
              <CardDescription className="font-medium text-red-500/70">
                Subjects requiring reinforcement based on your performance
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-3">
                {result.weakTopics.map((topic, i) => (
                  <Badge key={i} variant="outline" className="bg-red-500/10 text-red-500 border-red-500/30 text-xs font-bold py-1.5 px-4 rounded-lg uppercase tracking-wider">
                    {topic}
                  </Badge>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link href="/notes">
                  <Button variant="outline" className="border-red-500/30 text-red-500 hover:bg-red-500/10 font-bold uppercase tracking-widest text-xs h-12 px-6">
                    <BookOpen className="h-4 w-4 mr-2" /> Study Notes
                  </Button>
                </Link>
                <Link href={`/mock-tests?category=${result.mockTestId}`}>
                  <Button className="font-bold uppercase tracking-widest text-xs h-12 px-6 bg-red-600 hover:bg-red-700 text-white shadow-md">
                    <RotateCcw className="h-4 w-4 mr-2" /> Retake Test
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ─── CTA bar ─── */}
      <motion.div variants={itemVariants} initial="hidden" animate="visible">
        <div className="flex flex-wrap gap-3 justify-center py-4">
          <Link href="/mock-tests">
            <Button variant="outline" className="font-bold uppercase tracking-widest text-xs h-11 px-6 border-border/50">
              Browse More Tests
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button className="font-bold uppercase tracking-widest text-xs h-11 px-6 shadow-md">
              View Dashboard
            </Button>
          </Link>
        </div>
      </motion.div>

      <AiDoubtChat storageKey={`result-${id ?? "demo"}`} bottomOffset="bottom-6" />
    </div>
  );
}
