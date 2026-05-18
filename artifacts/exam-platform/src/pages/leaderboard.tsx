import {
  useGetLeaderboard,
  getGetLeaderboardQueryKey,
  useGetExamCategories,
  useGetUserAchievements,
  getGetUserAchievementsQueryKey,
} from "@workspace/api-client-react";
import { useState, useRef, useEffect } from "react";
import { PageMeta } from "@/components/PageMeta";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Flame, Target, Crown, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { AchievementRow } from "@/components/AchievementBadge";
import { useQueryClient } from "@tanstack/react-query";
import { db as firestoreDb } from "@/lib/firebase";
import { collection, onSnapshot } from "firebase/firestore";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.04 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0 },
};

type Period = "all" | "weekly" | "monthly";

function LeaderboardRowSkeleton() {
  return (
    <div className="grid grid-cols-[56px_1fr_100px_100px_100px_80px] gap-3 p-4 items-center">
      <Skeleton className="h-8 w-8 rounded-full mx-auto" />
      <div className="flex items-center gap-3">
        <Skeleton className="h-11 w-11 rounded-full shrink-0" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
      <Skeleton className="h-5 w-16 mx-auto" />
      <Skeleton className="h-5 w-14 mx-auto hidden sm:block" />
      <Skeleton className="h-5 w-10 mx-auto hidden md:block" />
      <Skeleton className="h-5 w-14 mx-auto hidden lg:block" />
    </div>
  );
}

function EmptyLeaderboard({ isFiltered }: { isFiltered: boolean }) {
  return (
    <div className="p-16 text-center">
      <div className="mx-auto h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-5">
        <Trophy className="h-8 w-8 text-muted-foreground/40" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-1">
        {isFiltered ? "No rankings in this category yet" : "No rankings yet"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-xs mx-auto">
        {isFiltered
          ? "Be the first to complete a mock test in this category and claim the top spot."
          : "Complete your first mock test to appear on the global leaderboard."}
      </p>
      <Link href="/mock-tests">
        <Button variant="outline" className="mt-6">
          Take a Mock Test
        </Button>
      </Link>
    </div>
  );
}

function RankChangeIndicator({ change }: { change: number | null | undefined }) {
  if (change == null) {
    return <span className="text-[10px] font-bold text-sky-400 bg-sky-400/10 border border-sky-400/20 rounded px-1.5 py-0.5">NEW</span>;
  }
  if (change > 0) {
    return (
      <span className="flex items-center gap-0.5 text-[10px] font-bold text-emerald-400">
        <TrendingUp className="h-3 w-3" />{change}
      </span>
    );
  }
  if (change < 0) {
    return (
      <span className="flex items-center gap-0.5 text-[10px] font-bold text-rose-400">
        <TrendingDown className="h-3 w-3" />{Math.abs(change)}
      </span>
    );
  }
  return <Minus className="h-3 w-3 text-muted-foreground/50" />;
}

interface PodiumCardProps {
  entry: { userId: string; displayName: string; photoURL?: string | null; xp: number; accuracy: number; achievements?: string[] };
  position: 1 | 2 | 3;
}

function PodiumCard({ entry, position }: PodiumCardProps) {
  const colors = {
    1: { border: "border-amber-500", text: "text-amber-500", bg: "bg-amber-500/10", height: "h-20" },
    2: { border: "border-slate-400", text: "text-slate-400", bg: "bg-slate-400/10", height: "h-14" },
    3: { border: "border-amber-700", text: "text-amber-700", bg: "bg-amber-700/10", height: "h-10" },
  }[position];
  const medals = { 1: "1st", 2: "2nd", 3: "3rd" };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: (position - 1) * 0.1 }}
      className="flex flex-col items-center gap-2 flex-1 max-w-[160px]"
    >
      {position === 1 && <Crown className="h-6 w-6 text-amber-500 fill-amber-500/30" />}
      <Avatar className={`border-2 shadow-lg ${colors.border} ${position === 1 ? "h-16 w-16" : "h-12 w-12"}`}>
        <AvatarImage src={entry.photoURL || ""} />
        <AvatarFallback className={`font-black ${colors.bg} ${colors.text}`}>
          {entry.displayName?.charAt(0).toUpperCase() || "U"}
        </AvatarFallback>
      </Avatar>
      <div className="text-center">
        <div className={`text-xs font-black uppercase tracking-widest ${colors.text}`}>{medals[position]}</div>
        <div className="font-bold text-sm text-foreground truncate max-w-[120px]">{entry.displayName}</div>
        <div className="text-[10px] font-bold text-primary font-mono">{entry.xp.toLocaleString()} XP</div>
        <div className="text-[10px] text-muted-foreground">{Number(entry.accuracy).toFixed(1)}% acc</div>
      </div>
      {entry.achievements && entry.achievements.length > 0 && (
        <div className="flex justify-center">
          <AchievementRow achievementIds={entry.achievements} max={2} />
        </div>
      )}
      <div className={`w-full rounded-t-sm ${colors.bg} border-t-2 ${colors.border} ${colors.height}`} />
    </motion.div>
  );
}

export default function Leaderboard() {
  const { user } = useAuth();
  const [category, setCategory] = useState<string>("global");
  const [period, setPeriod] = useState<Period>("all");
  const { data: categories } = useGetExamCategories();
  const queryClient = useQueryClient();

  const queryParams = {
    ...(category !== "global" ? { examCategory: category } : {}),
    limit: 50,
    period,
  };
  const queryKey = getGetLeaderboardQueryKey(queryParams);

  const { data: leaderboard, isLoading } = useGetLeaderboard(queryParams, {
    query: {
      queryKey,
      refetchInterval: 30000,
    },
  });

  // Firestore real-time listener — gracefully falls back if unavailable
  const unsubRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!firestoreDb) return;
    try {
      const colRef = collection(firestoreDb, "leaderboard");
      const unsub = onSnapshot(
        colRef,
        () => {
          queryClient.invalidateQueries({ queryKey: getGetLeaderboardQueryKey(queryParams) });
        },
        () => {
          // Firestore unavailable — polling covers it
        }
      );
      unsubRef.current = unsub;
    } catch {
      // Firestore not configured — polling covers it
    }
    return () => {
      unsubRef.current?.();
    };
  }, [category, period]);

  // Fetch user's own achievements
  const { data: myAchievements } = useGetUserAchievements(user?.uid || "", {
    query: {
      enabled: !!user,
      queryKey: getGetUserAchievementsQueryKey(user?.uid || ""),
    },
  });

  const podiumEntries = leaderboard?.slice(0, 3) ?? [];
  const listEntries = leaderboard?.slice(3) ?? [];

  // Find user's own rank if not in visible list
  const myEntry = user ? leaderboard?.find((e) => e.userId === user.uid) : null;
  const myRankInList = myEntry ? leaderboard?.findIndex((e) => e.userId === user?.uid) : -1;
  const isMyRankInTop = myRankInList !== undefined && myRankInList >= 0 && myRankInList < 50;

  // Track previous XP to detect changes for animation
  const prevXpRef = useRef<number | null>(null);
  const [xpGain, setXpGain] = useState<number | null>(null);
  useEffect(() => {
    if (!myEntry) return;
    if (prevXpRef.current !== null && myEntry.xp > prevXpRef.current) {
      setXpGain(myEntry.xp - prevXpRef.current);
      setTimeout(() => setXpGain(null), 2500);
    }
    prevXpRef.current = myEntry.xp;
  }, [myEntry?.xp]);

  const SITE_URL = (import.meta.env.VITE_SITE_URL as string | undefined) ?? "https://examai.in";

  return (
    <div className="container max-w-screen-xl py-12 space-y-8">
      <PageMeta
        title="Leaderboard — Top Exam Aspirants"
        description="See top-ranked students on ExamAI. Compete by XP, accuracy, and streaks across all Indian competitive exam categories — SSC, UPSC, Banking, Railway and more."
        keywords="exam leaderboard, top students ExamAI, competitive exam ranking, SSC UPSC ranking, exam preparation leaderboard"
        canonical="/leaderboard"
        schema={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          "name": "Leaderboard — Top Exam Aspirants on ExamAI",
          "description": "See top-ranked students on ExamAI by XP, accuracy, and streaks across all Indian competitive exam categories.",
          "url": `${SITE_URL}/leaderboard`,
          "isPartOf": { "@type": "WebSite", "name": "ExamAI", "url": SITE_URL },
        }}
      />
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <h1 className="text-4xl font-extrabold tracking-tight flex items-center justify-center gap-3">
          <Trophy className="h-10 w-10 text-amber-500" /> Hall of Fame
        </h1>
        <p className="text-lg text-muted-foreground">
          Top performers across all categories. Consistency and accuracy are rewarded.
        </p>
      </div>

      {/* Period Tabs */}
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-card/50 border border-border/50 backdrop-blur-sm">
          {(["all", "weekly", "monthly"] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-5 py-2 rounded-lg text-sm font-bold transition-all ${
                period === p
                  ? "bg-primary text-primary-foreground shadow"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`btn-period-${p}`}
            >
              {p === "all" ? "All Time" : p === "weekly" ? "This Week" : "This Month"}
            </button>
          ))}
        </div>
      </div>

      {/* Category Tabs */}
      <Tabs defaultValue="global" onValueChange={setCategory} className="w-full" data-testid="tabs-leaderboard">
        <div className="flex justify-center mb-8 overflow-x-auto pb-2">
          <TabsList className="h-12 bg-card/50 backdrop-blur-sm border border-border/50 p-1">
            <TabsTrigger value="global" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-semibold px-6">
              Global
            </TabsTrigger>
            {categories?.map((cat) => (
              <TabsTrigger
                key={cat.id}
                value={cat.slug}
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-semibold px-6"
              >
                {cat.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value={category} className="mt-0 space-y-6">
          {/* Podium */}
          {!isLoading && podiumEntries.length >= 3 && (
            <div className="rounded-xl border border-border/50 bg-card/40 backdrop-blur-md p-8 shadow-2xl glass-card">
              <h2 className="text-center text-xs font-bold uppercase tracking-widest text-muted-foreground mb-8">Top Performers</h2>
              <div className="flex items-end justify-center gap-6">
                {podiumEntries[1] && <PodiumCard entry={podiumEntries[1]} position={2} />}
                {podiumEntries[0] && <PodiumCard entry={podiumEntries[0]} position={1} />}
                {podiumEntries[2] && <PodiumCard entry={podiumEntries[2]} position={3} />}
              </div>
            </div>
          )}

          {/* Main List */}
          <div className="rounded-xl border border-border/50 bg-card/40 backdrop-blur-md overflow-hidden shadow-2xl glass-card">
            <div className="grid grid-cols-[56px_1fr_100px_100px_100px_80px] gap-3 p-4 text-xs font-bold text-muted-foreground uppercase tracking-widest border-b border-border/50 bg-muted/30">
              <div className="text-center">Rank</div>
              <div>Aspirant</div>
              <div className="text-center">XP</div>
              <div className="text-center hidden sm:block">Accuracy</div>
              <div className="text-center hidden md:block">Streak</div>
              <div className="text-center hidden lg:block">Badges</div>
            </div>

            <div className="divide-y divide-border/30">
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <LeaderboardRowSkeleton key={i} />
                ))
              ) : leaderboard?.length ? (
                <motion.div variants={containerVariants} initial="hidden" animate="visible">
                  {(podiumEntries.length >= 3 ? listEntries : leaderboard).map((entry, idx) => {
                    const rank = podiumEntries.length >= 3 ? idx + 4 : idx + 1;
                    const isMe = user?.uid === entry.userId;
                    const hasRankChange = period === "all";

                    return (
                      <motion.div
                        variants={itemVariants}
                        key={entry.userId}
                        className={`grid grid-cols-[56px_1fr_100px_100px_100px_80px] gap-3 p-4 items-center transition-colors hover:bg-muted/20 ${
                          isMe ? "bg-primary/5 border-l-2 border-primary/40" : ""
                        }`}
                        data-testid={`row-leaderboard-${entry.userId}`}
                      >
                        <div className="flex flex-col items-center gap-1">
                          <span className="font-black text-lg text-muted-foreground">{rank}</span>
                          {hasRankChange && (
                            <RankChangeIndicator change={entry.rankChange} />
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <Avatar className="h-11 w-11 border-2 border-border/50 shadow-sm">
                              <AvatarImage src={entry.photoURL || ""} />
                              <AvatarFallback className="font-bold bg-muted text-foreground">
                                {entry.displayName?.charAt(0).toUpperCase() || "U"}
                              </AvatarFallback>
                            </Avatar>
                            {isMe && xpGain && (
                              <motion.div
                                initial={{ opacity: 1, y: 0 }}
                                animate={{ opacity: 0, y: -24 }}
                                transition={{ duration: 2.5, ease: "easeOut" }}
                                className="absolute -top-2 -right-2 text-[10px] font-black text-emerald-400 bg-emerald-400/10 border border-emerald-400/30 rounded-full px-1.5 py-0.5 pointer-events-none whitespace-nowrap z-10"
                              >
                                +{xpGain} XP
                              </motion.div>
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-sm flex items-center gap-1.5">
                              {entry.displayName}
                              {entry.isPremium && <Crown className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />}
                              {isMe && <span className="text-[9px] font-black text-primary bg-primary/10 border border-primary/20 rounded px-1">YOU</span>}
                            </div>
                            <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">{entry.testsAttempted} tests</div>
                          </div>
                        </div>

                        <div className="text-center font-black text-primary text-base font-mono">
                          {entry.xp.toLocaleString()}
                        </div>

                        <div className="text-center hidden sm:flex justify-center items-center gap-1 font-bold text-sm">
                          <Target className="h-3.5 w-3.5 text-blue-500" />
                          {Number(entry.accuracy).toFixed(1)}%
                        </div>

                        <div className="text-center hidden md:flex justify-center items-center gap-1 font-bold text-sm">
                          <Flame className={`h-3.5 w-3.5 ${entry.streak && entry.streak >= 3 ? "text-orange-500 fill-orange-500/20" : "text-muted-foreground"}`} />
                          {entry.streak || 0}
                        </div>

                        <div className="hidden lg:flex justify-center">
                          <AchievementRow achievementIds={entry.achievements ?? []} max={3} />
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              ) : (
                <EmptyLeaderboard isFiltered={category !== "global"} />
              )}
            </div>
          </div>

          {/* Pinned own rank (if user is not in visible top N) */}
          {user && myEntry && !isMyRankInTop && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-primary/30 bg-primary/5 backdrop-blur-md overflow-hidden shadow-lg"
            >
              <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-primary/60 border-b border-primary/20">
                Your Rank
              </div>
              <div className="grid grid-cols-[56px_1fr_100px_100px_100px_80px] gap-3 p-4 items-center">
                <div className="flex flex-col items-center gap-1">
                  <span className="font-black text-lg text-muted-foreground">#{myEntry.rank}</span>
                  {period === "all" && <RankChangeIndicator change={myEntry.rankChange} />}
                </div>
                <div className="flex items-center gap-3">
                  <Avatar className="h-11 w-11 border-2 border-primary/40">
                    <AvatarImage src={user.photoURL || ""} />
                    <AvatarFallback className="font-bold bg-primary/10 text-primary">
                      {user.displayName?.charAt(0).toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-bold text-sm flex items-center gap-1.5">
                      {user.displayName || "You"}
                      <span className="text-[9px] font-black text-primary bg-primary/10 border border-primary/20 rounded px-1">YOU</span>
                    </div>
                    <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">{myEntry.testsAttempted} tests</div>
                  </div>
                </div>
                <div className="text-center font-black text-primary text-base font-mono">{myEntry.xp.toLocaleString()}</div>
                <div className="text-center hidden sm:flex justify-center items-center gap-1 font-bold text-sm">
                  <Target className="h-3.5 w-3.5 text-blue-500" />
                  {Number(myEntry.accuracy).toFixed(1)}%
                </div>
                <div className="text-center hidden md:flex justify-center items-center gap-1 font-bold text-sm">
                  <Flame className={`h-3.5 w-3.5 ${myEntry.streak && myEntry.streak >= 3 ? "text-orange-500" : "text-muted-foreground"}`} />
                  {myEntry.streak || 0}
                </div>
                <div className="hidden lg:flex justify-center">
                  <AchievementRow achievementIds={myAchievements?.map((a) => a.achievementId) ?? []} max={3} />
                </div>
              </div>
            </motion.div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
