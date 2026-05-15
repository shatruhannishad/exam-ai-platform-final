import { useParams, Link, useLocation } from "wouter";
import { PageMeta } from "@/components/PageMeta";
import { useAuth } from "@/lib/auth-context";
import { useListUserResults, getListUserResultsQueryKey } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { UpgradePrompt } from "@/components/UpgradePrompt";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Trophy, Clock, Target, ArrowLeft, BrainCircuit, CheckCircle2, XCircle, MinusCircle, Crosshair, Lightbulb, Sparkles, Zap, TrendingUp, LogIn } from "lucide-react";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { AchievementPopup, consumeAchievementPopup, type AchievementPopupPayload } from "@/components/AchievementPopup";
import AiDoubtChat from "@/components/AiDoubtChat";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 }
};

const AI_TIPS = [
  "Focus on your weak subjects by allocating 60% of study time to topics where your accuracy is below 50%.",
  "Practice timed mini-tests to build speed — aim to spend no more than 90 seconds per question.",
  "Review each wrong answer immediately after the test to avoid reinforcing incorrect patterns.",
  "Space out your revision using the Leitner system: revisit difficult topics every 2 days, easier ones weekly.",
  "Target questions you skipped first in your next attempt — skipped questions often yield the easiest score gains.",
];

export default function Result() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [popupPayload, setPopupPayload] = useState<AchievementPopupPayload | null>(null);

  const { data: results, isLoading, error } = useListUserResults(user?.uid || 'demo-user', undefined, {
    query: { enabled: !!user, queryKey: getListUserResultsQueryKey(user?.uid || 'demo-user') }
  });

  const result = results?.find(r => r.id === id);
  const errorStatus = (error as { status?: number } | null)?.status;

  // Consume achievement popup from sessionStorage after result loads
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

  // Not authenticated — prompt sign-in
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

  // API returned 401 (token expired mid-session)
  if (errorStatus === 401) {
    return (
      <div className="container max-w-screen-xl py-24 flex flex-col items-center justify-center text-center">
        <div className="h-20 w-20 bg-muted rounded-2xl flex items-center justify-center mb-6">
          <LogIn className="h-10 w-10 text-muted-foreground/50" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight mb-2">Session Expired</h1>
        <p className="text-muted-foreground text-lg mb-8 max-w-md">Your session has expired. Please sign in again to view your results.</p>
        <Button size="lg" className="font-bold tracking-widest uppercase text-xs h-12 px-8 shadow-md" onClick={() => setLocation('/login')}>
          Sign In Again
        </Button>
      </div>
    );
  }

  // API returned 403 — result belongs to another user or premium subscription required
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
        <h1 className="text-3xl font-extrabold tracking-tight mb-2">Telemetry Not Found</h1>
        <p className="text-muted-foreground text-lg mb-8 max-w-md">The execution log you requested does not exist or has been classified.</p>
        <Link href="/dashboard">
          <Button size="lg" className="font-bold tracking-widest uppercase text-xs h-12 px-8 shadow-md">Return to Base</Button>
        </Link>
      </div>
    );
  }

  const pieData = [
    { name: 'Secured', value: result.correct, color: 'hsl(var(--primary))' },
    { name: 'Failed', value: result.wrong, color: 'hsl(var(--destructive))' },
    { name: 'Evaded', value: result.skipped, color: 'hsl(var(--muted-foreground))' },
  ];

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  const timeSpentData = result.timeSpentPerSubject && result.timeSpentPerSubject.length > 0
    ? result.timeSpentPerSubject
    : null;

  const scorePercent = Math.round((result.score / result.totalQuestions) * 100);
  const rankPercentile = result.rank ? Math.max(1, 100 - Math.round((result.rank / 1000) * 100)) : null;

  return (
    <div className="container max-w-screen-xl py-8 space-y-8">
      <PageMeta
        title="Test Result"
        description="View your detailed mock test result — score breakdown, subject-wise accuracy, weak topics, and AI insights on ExamAI."
      />
      {/* Achievement popup overlay */}
      <AchievementPopup payload={popupPayload} onClose={() => setPopupPayload(null)} />

      <div>
        <Link href="/dashboard" className="text-muted-foreground hover:text-primary flex items-center gap-2 text-xs font-bold uppercase tracking-widest mb-6 w-fit transition-colors" data-testid="link-back-dashboard">
          <ArrowLeft className="h-4 w-4" /> Abort to Base
        </Link>
        <Badge variant="outline" className="mb-3 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Mission Report</Badge>
        <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase line-clamp-1">{result.mockTestTitle}</h1>
      </div>

      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Score Overview */}
        <motion.div variants={itemVariants}>
          <Card className="flex flex-col border-border/50 bg-card/40 backdrop-blur-sm shadow-xl glass-card h-full">
            <CardHeader className="text-center pb-2 bg-muted/5 border-b border-border/30">
              <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Execution Score</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col items-center justify-center space-y-8 py-10">
              <div className="relative">
                <svg viewBox="0 0 100 100" className="w-52 h-52 drop-shadow-xl">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="hsl(var(--muted))" strokeWidth="6" />
                  <circle
                    cx="50" cy="50" r="45" fill="none"
                    stroke="hsl(var(--primary))"
                    strokeWidth="8"
                    strokeDasharray={`${(result.score / result.totalQuestions) * 283} 283`}
                    strokeLinecap="round"
                    transform="rotate(-90 50 50)"
                    className="drop-shadow-[0_0_8px_rgba(var(--primary),0.5)]"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className="text-6xl font-black text-foreground font-mono tracking-tighter">{result.score}</span>
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest border-t border-border/50 mt-2 pt-2 px-6">/ {result.totalQuestions}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 w-full">
                <div className="bg-card rounded-xl p-4 text-center border border-border/50 shadow-inner">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center justify-center gap-1.5 mb-2"><Target className="h-3.5 w-3.5 text-blue-500" /> Accuracy</div>
                  <div className="text-2xl font-black font-mono">{result.accuracy.toFixed(1)}%</div>
                </div>
                <div className="bg-card rounded-xl p-4 text-center border border-border/50 shadow-inner">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center justify-center gap-1.5 mb-2"><Clock className="h-3.5 w-3.5 text-orange-500" /> Duration</div>
                  <div className="text-xl font-black font-mono leading-relaxed">{formatTime(result.timeTaken)}</div>
                </div>
              </div>

              {/* XP Gained */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4, type: "spring" }}
                className="w-full bg-amber-500/10 border border-amber-500/25 rounded-xl p-3 flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-amber-400" />
                  <span className="text-xs font-black uppercase tracking-widest text-amber-400/80">XP Gained</span>
                </div>
                <span className="font-black text-xl text-amber-400 font-mono">+{xpGained}</span>
              </motion.div>

              {result.rank && (
                <div className="bg-amber-500/10 text-amber-500 border border-amber-500/30 w-full rounded-xl p-4 text-center flex items-center justify-center gap-3 shadow-inner">
                  <Trophy className="h-6 w-6" />
                  <div>
                    <span className="font-black text-lg uppercase tracking-wider font-mono">Rank #{result.rank}</span>
                    {rankPercentile && (
                      <p className="text-[10px] font-bold text-amber-400/70 uppercase tracking-widest mt-0.5">Top {rankPercentile}%</p>
                    )}
                  </div>
                </div>
              )}

              {/* Rank improvement hint */}
              {result.rank && result.rank <= 10 && (
                <div className="w-full bg-primary/10 border border-primary/25 rounded-xl p-3 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <span className="text-xs font-bold text-primary">Elite — Top 10 globally</span>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Breakdown & Analysis */}
        <motion.div variants={itemVariants} className="md:col-span-2 space-y-6 flex flex-col">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="border-border/50 bg-card/60 shadow-sm glass-card overflow-hidden relative group">
              <div className="absolute inset-0 bg-primary/5 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              <CardContent className="p-6 flex items-center justify-between relative z-10">
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Secured</p>
                  <p className="text-4xl font-black text-primary font-mono">{result.correct}</p>
                </div>
                <CheckCircle2 className="h-12 w-12 text-primary/30" />
              </CardContent>
            </Card>
            <Card className="border-border/50 bg-card/60 shadow-sm glass-card overflow-hidden relative group">
              <div className="absolute inset-0 bg-destructive/5 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              <CardContent className="p-6 flex items-center justify-between relative z-10">
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Failed</p>
                  <p className="text-4xl font-black text-destructive font-mono">{result.wrong}</p>
                </div>
                <XCircle className="h-12 w-12 text-destructive/30" />
              </CardContent>
            </Card>
            <Card className="border-border/50 bg-card/60 shadow-sm glass-card overflow-hidden relative group">
              <div className="absolute inset-0 bg-muted/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
              <CardContent className="p-6 flex items-center justify-between relative z-10">
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Evaded</p>
                  <p className="text-4xl font-black font-mono text-muted-foreground">{result.skipped}</p>
                </div>
                <MinusCircle className="h-12 w-12 text-muted-foreground/30" />
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-[350px]">
            <Card className="flex flex-col glass-card border-border/50 shadow-md">
              <CardHeader className="bg-muted/5 border-b border-border/30">
                <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Target Outcome</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 p-6 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontWeight: 'bold' }}
                      itemStyle={{ color: 'hsl(var(--foreground))', fontWeight: 'bold' }}
                      formatter={(value) => [`${value} targets`, '']}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4 text-[10px] font-bold uppercase tracking-widest">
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
              <CardHeader className="bg-muted/5 border-b border-border/30">
                <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Sector Analysis</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 p-6">
                {result.subjectWise && result.subjectWise.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={result.subjectWise} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" opacity={0.5} />
                      <XAxis type="number" hide domain={[0, 100]} />
                      <YAxis dataKey="subject" type="category" axisLine={false} tickLine={false} width={90} tick={{ fill: 'hsl(var(--foreground))', fontSize: 10, fontWeight: 700 }} />
                      <Tooltip
                        cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontWeight: 'bold' }}
                        formatter={(value) => [`${Number(value).toFixed(1)}% ACC`, 'Accuracy']}
                      />
                      <Bar dataKey="accuracy" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={24} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                    <Crosshair className="h-8 w-8 mb-2 opacity-20" />
                    <span className="text-xs font-bold uppercase tracking-widest">Insufficient Sector Data</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </motion.div>

      {/* Performance Summary Bar */}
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

      {/* Time Spent Per Subject */}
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
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={timeSpentData} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" opacity={0.5} />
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
                    <Bar dataKey="timeSpent" fill="hsl(var(--primary) / 0.7)" radius={[0, 4, 4, 0]} barSize={28} />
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

      {/* AI Improvement Tips */}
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
              General strategies based on your performance profile. Personalized AI-generated tips will be available once the AI service layer is connected.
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

      {result.weakTopics && result.weakTopics.length > 0 && (
        <motion.div variants={itemVariants} initial="hidden" animate="visible">
          <Card className="border-red-500/20 bg-red-500/5 glass-card shadow-md">
            <CardHeader className="border-b border-red-500/10">
              <CardTitle className="flex items-center gap-2 text-red-500 text-sm font-bold uppercase tracking-widest">
                <BrainCircuit className="h-5 w-5" /> Identified Vulnerabilities
              </CardTitle>
              <CardDescription className="font-medium text-red-500/70">Sectors requiring immediate reinforcement based on execution log</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-3">
                {result.weakTopics.map((topic, i) => (
                  <Badge key={i} variant="outline" className="bg-red-500/10 text-red-600 border-red-500/30 text-xs font-bold py-1.5 px-4 rounded-lg uppercase tracking-wider">
                    {topic}
                  </Badge>
                ))}
              </div>
              <div className="mt-8 flex gap-4">
                <Link href="/notes">
                  <Button variant="outline" className="border-red-500/30 text-red-600 hover:bg-red-500/10 font-bold uppercase tracking-widest text-xs h-12 px-6">Access Intel</Button>
                </Link>
                <Link href={`/mock-tests?category=${result.mockTestId}`}>
                  <Button className="font-bold uppercase tracking-widest text-xs h-12 px-6 bg-red-600 hover:bg-red-700 text-white shadow-md">Re-engage Target</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <AiDoubtChat
        storageKey={`result-${id ?? "demo"}`}
      />
    </div>
  );
}
