import { useAuth } from "@/lib/auth-context";
import { PageMeta } from "@/components/PageMeta";
import {
  useGetUserDashboardStats,
  getGetUserDashboardStatsQueryKey,
  useGetUserAchievements,
  getGetUserAchievementsQueryKey,
  useGetUserRankHistory,
  getGetUserRankHistoryQueryKey,
} from "@workspace/api-client-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Trophy,
  Target,
  Flame,
  Activity,
  Clock,
  Crosshair,
  Medal,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  AchievementBadge,
  ACHIEVEMENTS_CONFIG,
} from "@/components/AchievementBadge";
import { DailyGoalsCard } from "@/components/DailyGoalsCard";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { RankPredictionCard } from "@/components/RankPredictionCard";
import { AiInsightsCard } from "@/components/AiInsightsCard";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

export default function Dashboard() {
  const { user } = useAuth();

  const { data: stats, isLoading } = useGetUserDashboardStats(
    user?.uid || "demo-user",
    {
      query: {
        enabled: !!user,
        queryKey: getGetUserDashboardStatsQueryKey(user?.uid || "demo-user"),
      },
    },
  );

  const { data: achievements } = useGetUserAchievements(user?.uid || "", {
    query: {
      enabled: !!user,
      queryKey: getGetUserAchievementsQueryKey(user?.uid || ""),
    },
  });

  const { data: rankHistory } = useGetUserRankHistory(user?.uid || "", {
    query: {
      enabled: !!user,
      queryKey: getGetUserRankHistoryQueryKey(user?.uid || ""),
    },
  });

  if (isLoading || !stats) {
    return (
      <div className="container max-w-screen-2xl py-8 space-y-6">
        <Skeleton
          className="h-10 w-[300px]"
          data-testid="skeleton-dashboard-title"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[140px] rounded-xl glass-card" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-[450px] lg:col-span-2 rounded-xl glass-card" />
          <Skeleton className="h-[450px] rounded-xl glass-card" />
        </div>
      </div>
    );
  }

  const userId = user?.uid || "";
  const safeRecentResults = Array.isArray(stats.recentResults) ? stats.recentResults : [];
  const safeSubjectPerformance = Array.isArray(stats.subjectPerformance) ? stats.subjectPerformance : [];
  const safeWeeklyActivity = Array.isArray(stats.weeklyActivity) ? stats.weeklyActivity : [];

  return (
    <div className="container max-w-screen-2xl py-8 space-y-8">
      <PageMeta
        title="Dashboard"
        description="Your personalized ExamAI command center — view XP, rank, streak, accuracy, recent results, and AI-powered study recommendations."
        noindex={true}
      />
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase">
            Command Center
          </h1>
          <p className="text-muted-foreground text-lg mt-1">
            Operative {user?.displayName || "Aspirant"} • Session Active
          </p>
        </div>
        {user?.isPremium && (
          <Badge
            variant="outline"
            className="bg-amber-500/10 text-amber-500 border-amber-500/20 px-3 py-1 font-bold tracking-widest uppercase text-[10px]"
            data-testid="badge-premium"
          >
            Pro Status
          </Badge>
        )}
      </div>

      {/* Achievements */}
      {Array.isArray(achievements) && achievements.length > 0 && (
        <Card className="glass-card border-border/50 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg uppercase tracking-wider font-bold flex items-center gap-2">
              <Medal className="h-5 w-5 text-amber-500" /> Achievements
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {(Array.isArray(achievements) ? achievements : []).map((a) => (
                <AchievementBadge
                  key={a.id}
                  achievementId={a.achievementId}
                  size="lg"
                  showTooltip={true}
                />
              ))}
              {ACHIEVEMENTS_CONFIG.filter(
                (c) => !achievements.some((a) => a.achievementId === c.id),
              )
                .slice(0, 3)
                .map((c) => (
                  <AchievementBadge
                    key={c.id}
                    achievementId={c.id}
                    size="lg"
                    showTooltip={true}
                    className="opacity-25 grayscale"
                  />
                ))}
            </div>
            <p className="text-[10px] text-muted-foreground mt-3 uppercase tracking-widest font-semibold">
              {Array.isArray(achievements) ? achievements.length : 0} /{" "}
              {ACHIEVEMENTS_CONFIG.length} unlocked
            </p>
          </CardContent>
        </Card>
      )}

      {/* Top Stats */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        <motion.div variants={itemVariants}>
          <StatCard
            title="Total XP"
            value={(stats.xp ?? 0).toLocaleString()}
            icon={<Trophy className="h-6 w-6 text-amber-500" />}
            trend="Global Top 15%"
            trendUp={true}
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatCard
            title="Global Rank"
            value={`#${stats.rank}`}
            icon={<Activity className="h-6 w-6 text-blue-500" />}
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatCard
            title="Accuracy"
            value={`${stats.accuracy}%`}
            icon={<Target className="h-6 w-6 text-emerald-500" />}
            trend="+2% vs last week"
            trendUp={true}
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatCard
            title="Current Streak"
            value={`${stats.streak} Days`}
            icon={<Flame className="h-6 w-6 text-orange-500" />}
          />
        </motion.div>
      </motion.div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        {/* Left Column: Charts and Activity */}
        <motion.div variants={itemVariants} className="lg:col-span-2 space-y-6">
          <Card className="glass-card border-border/50 shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg uppercase tracking-wider font-bold">
                Execution Volume (7 Days)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={safeWeeklyActivity}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="hsl(var(--border))"
                      opacity={0.5}
                    />
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{
                        fill: "hsl(var(--muted-foreground))",
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                      dy={10}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{
                        fill: "hsl(var(--muted-foreground))",
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    />
                    <Tooltip
                      cursor={{ fill: "hsl(var(--muted)/0.5)" }}
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "8px",
                        fontWeight: 600,
                        boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                      }}
                    />
                    <Bar
                      dataKey="testsAttempted"
                      fill="hsl(var(--primary))"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={50}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Activity Heatmap */}
          <ActivityHeatmap userId={userId} />

          {/* Progress History Chart */}
          {safeRecentResults.length >= 2 && (
            <Card className="glass-card border-border/50 shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg uppercase tracking-wider font-bold flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" /> Progress History
                </CardTitle>
                <CardDescription className="text-muted-foreground/70 font-medium">
                  Score % and accuracy across your last{" "}
                  {Math.min(safeRecentResults.length, 10)} operations
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[240px] w-full mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={[...safeRecentResults]
                        .reverse()
                        .slice(0, 10)
                        .map((r, i) => ({
                          test: `#${i + 1}`,
                          score: Math.round((r.score / r.totalQuestions) * 100),
                          accuracy: Math.round(r.accuracy),
                          label: r.mockTestTitle || `Test ${i + 1}`,
                        }))}
                      margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="hsl(var(--border))"
                        opacity={0.5}
                      />
                      <XAxis
                        dataKey="test"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: "hsl(var(--muted-foreground))",
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                        dy={8}
                      />
                      <YAxis
                        domain={[0, 100]}
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: "hsl(var(--muted-foreground))",
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                        tickFormatter={(v) => `${v}%`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "8px",
                          fontWeight: 600,
                          boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.15)",
                        }}
                        formatter={(value: number, name: string) => [
                          `${value}%`,
                          name === "score" ? "Score" : "Accuracy",
                        ]}
                        labelFormatter={(label) => `Test ${label}`}
                      />
                      <Legend
                        formatter={(v) => (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              textTransform: "uppercase",
                              letterSpacing: "0.1em",
                              color: "hsl(var(--muted-foreground))",
                            }}
                          >
                            {v === "score" ? "Score %" : "Accuracy %"}
                          </span>
                        )}
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2.5}
                        dot={{
                          r: 4,
                          fill: "hsl(var(--primary))",
                          strokeWidth: 0,
                        }}
                        activeDot={{ r: 6 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="accuracy"
                        stroke="hsl(142 76% 52%)"
                        strokeWidth={2}
                        dot={{ r: 3, fill: "hsl(142 76% 52%)", strokeWidth: 0 }}
                        activeDot={{ r: 5 }}
                        strokeDasharray="5 3"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Rank & XP History Chart */}
          {rankHistory && rankHistory.length >= 2 && (
            <Card
              className="glass-card border-border/50 shadow-md"
              data-testid="card-rank-xp-history"
            >
              <CardHeader className="pb-2">
                <CardTitle className="text-lg uppercase tracking-wider font-bold flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-500" /> Rank & XP
                  History
                </CardTitle>
                <CardDescription className="text-muted-foreground/70 font-medium">
                  Your rank and XP over the last {rankHistory.length} day
                  {rankHistory.length !== 1 ? "s" : ""}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[260px] w-full mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={rankHistory.map((s) => ({
                        date: new Date(s.snapshotDate).toLocaleDateString(
                          "en-IN",
                          { month: "short", day: "numeric" },
                        ),
                        rank: s.rank,
                        xp: s.xp,
                      }))}
                      margin={{ top: 8, right: 16, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="hsl(var(--border))"
                        opacity={0.5}
                      />
                      <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: "hsl(var(--muted-foreground))",
                          fontSize: 10,
                          fontWeight: 600,
                        }}
                        dy={8}
                        interval="preserveStartEnd"
                      />
                      <YAxis
                        yAxisId="xp"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: "hsl(var(--muted-foreground))",
                          fontSize: 10,
                          fontWeight: 600,
                        }}
                        tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                      />
                      <YAxis
                        yAxisId="rank"
                        orientation="right"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: "hsl(var(--muted-foreground))",
                          fontSize: 10,
                          fontWeight: 600,
                        }}
                        reversed={true}
                        tickFormatter={(v) => `#${v}`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "8px",
                          fontWeight: 600,
                          boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.15)",
                        }}
                        formatter={(value: number, name: string) => [
                          name === "rank"
                            ? `#${value}`
                            : value.toLocaleString(),
                          name === "rank" ? "Rank" : "XP",
                        ]}
                      />
                      <Legend
                        formatter={(v) => (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              textTransform: "uppercase",
                              letterSpacing: "0.1em",
                              color: "hsl(var(--muted-foreground))",
                            }}
                          >
                            {v === "xp" ? "XP" : "Rank"}
                          </span>
                        )}
                      />
                      <Line
                        yAxisId="xp"
                        type="monotone"
                        dataKey="xp"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2.5}
                        dot={{
                          r: 3,
                          fill: "hsl(var(--primary))",
                          strokeWidth: 0,
                        }}
                        activeDot={{ r: 5 }}
                        name="xp"
                      />
                      <Line
                        yAxisId="rank"
                        type="monotone"
                        dataKey="rank"
                        stroke="hsl(38 92% 60%)"
                        strokeWidth={2}
                        dot={{ r: 3, fill: "hsl(38 92% 60%)", strokeWidth: 0 }}
                        activeDot={{ r: 5 }}
                        strokeDasharray="5 3"
                        name="rank"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[10px] text-muted-foreground/60 uppercase tracking-widest font-semibold mt-3">
                  Rank axis is inverted — lower number means higher rank
                </p>
              </CardContent>
            </Card>
          )}

          <Card className="glass-card border-border/50 shadow-md">
            <CardHeader>
              <CardTitle className="text-lg uppercase tracking-wider font-bold">
                Recent Operations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {safeRecentResults.length > 0 ? (
                  safeRecentResults.slice(0, 5).map((result) => (
                    <div
                      key={result.id}
                      className="flex items-center justify-between p-4 rounded-xl border border-border/40 bg-muted/10 hover:bg-muted/30 transition-colors group"
                      data-testid={`row-recent-result-${result.id}`}
                    >
                      <div>
                        <Link
                          href={`/results/${result.id}`}
                          className="font-bold text-base group-hover:text-primary transition-colors"
                        >
                          {result.mockTestTitle || "Tactical Mock Test"}
                        </Link>
                        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-widest flex items-center gap-2 mt-2">
                          <Clock className="h-3 w-3" />{" "}
                          {new Date(result.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-black text-xl font-mono">
                          {result.score}{" "}
                          <span className="text-muted-foreground text-sm">
                            / {result.totalQuestions}
                          </span>
                        </div>
                        <div
                          className={`text-[10px] uppercase tracking-widest font-bold mt-1 ${result.accuracy >= 70 ? "text-emerald-500" : result.accuracy >= 50 ? "text-amber-500" : "text-destructive"}`}
                        >
                          {result.accuracy}% ACC
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center border border-dashed border-border/50 rounded-xl bg-muted/5">
                    <Crosshair className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-muted-foreground text-sm font-semibold uppercase tracking-wider">
                      No operations logged.
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Right Column: AI Insights, Goals, Rank Prediction, Sector Performance */}
        <motion.div variants={itemVariants} className="space-y-6">
          <AiInsightsCard userId={userId} examReadiness={stats.examReadiness} />

          <DailyGoalsCard userId={userId} />

          <RankPredictionCard userId={userId} />

          <Card className="glass-card border-border/50 shadow-md">
            <CardHeader>
              <CardTitle className="text-lg uppercase tracking-wider font-bold">
                Sector Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              {safeSubjectPerformance.length > 2 ? (
                <div className="h-[250px] w-full mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart
                      cx="50%"
                      cy="50%"
                      outerRadius="70%"
                      data={safeSubjectPerformance}
                    >
                      <PolarGrid stroke="hsl(var(--border))" />
                      <PolarAngleAxis
                        dataKey="subject"
                        tick={{
                          fill: "hsl(var(--muted-foreground))",
                          fontSize: 10,
                          fontWeight: 600,
                        }}
                      />
                      <PolarRadiusAxis
                        angle={30}
                        domain={[0, 100]}
                        tick={false}
                        axisLine={false}
                      />
                      <Radar
                        name="Accuracy"
                        dataKey="accuracy"
                        stroke="hsl(var(--primary))"
                        fill="hsl(var(--primary))"
                        fillOpacity={0.3}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "8px",
                          fontWeight: 600,
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="space-y-5 mt-2">
                  {safeSubjectPerformance.map((subject) => (
                    <div key={subject.subject}>
                      <div className="flex justify-between text-xs font-bold uppercase tracking-widest mb-2">
                        <span className="text-muted-foreground">
                          {subject.subject}
                        </span>
                        <span className="text-foreground">
                          {subject.accuracy}%
                        </span>
                      </div>
                      <Progress
                        value={subject.accuracy}
                        className="h-2 bg-muted"
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  trend,
  trendUp,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
}) {
  return (
    <Card className="glass-card border-border/50 shadow-sm relative overflow-hidden group">
      <div className="absolute right-0 top-0 h-full w-1/2 bg-gradient-to-l from-muted/30 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0 pb-4">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
            {title}
          </p>
          <div className="h-10 w-10 rounded-xl bg-card border border-border/50 flex items-center justify-center shadow-sm">
            {icon}
          </div>
        </div>
        <div>
          <div className="text-3xl font-black tracking-tight font-mono">
            {value}
          </div>
          {trend && (
            <p
              className={`text-xs font-bold mt-2 ${trendUp ? "text-emerald-500" : "text-muted-foreground"}`}
            >
              {trend}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
