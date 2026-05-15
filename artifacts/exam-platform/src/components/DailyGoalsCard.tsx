import { useGetDailyGoals, getGetDailyGoalsQueryKey, useUpdateGoalProgress } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, Circle, Target, Flame } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";

interface DailyGoalsCardProps {
  userId: string;
}

const GOAL_ICONS: Record<string, React.ReactNode> = {
  mock_test: <Target className="h-4 w-4 text-blue-400" />,
  reading: <Flame className="h-4 w-4 text-amber-400" />,
  practice_questions: <CheckCircle2 className="h-4 w-4 text-emerald-400" />,
};

export function DailyGoalsCard({ userId }: DailyGoalsCardProps) {
  const today = new Date().toISOString().slice(0, 10);
  const queryClient = useQueryClient();

  const { data, isLoading } = useGetDailyGoals(userId, { date: today }, {
    query: {
      enabled: !!userId,
      queryKey: getGetDailyGoalsQueryKey(userId, { date: today }),
    },
  });

  const goals = data?.goals ?? [];
  const streak = data?.streak ?? 0;

  const { mutate: updateProgress } = useUpdateGoalProgress({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: getGetDailyGoalsQueryKey(userId, { date: today }),
        });
      },
    },
  });

  const completedCount = goals.filter((g) => g.completed).length;
  const totalCount = goals.length;
  const allDone = completedCount === totalCount && totalCount > 0;

  if (isLoading) {
    return (
      <Card className="glass-card border-border/50 shadow-md">
        <CardHeader className="pb-3">
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`glass-card border-border/50 shadow-md ${allDone ? "border-emerald-500/30 bg-emerald-500/5" : ""}`}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg uppercase tracking-wider font-bold flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            Today's Goals
          </span>
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${allDone ? "bg-emerald-500/20 text-emerald-500" : "bg-muted text-muted-foreground"}`}>
            {completedCount}/{totalCount}
          </span>
        </CardTitle>
        <div className="flex items-center justify-between">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })}
          </p>
          {streak > 0 && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-orange-500 uppercase tracking-widest">
              <Flame className="h-3 w-3" /> {streak}d streak
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {goals.map((goal) => {
          const pct = Math.round((goal.progress / goal.target) * 100);
          return (
            <motion.div
              key={goal.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className={`p-3 rounded-xl border transition-colors ${goal.completed ? "border-emerald-500/30 bg-emerald-500/5" : "border-border/40 bg-muted/10"}`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {GOAL_ICONS[goal.goalType] ?? <Circle className="h-4 w-4 text-muted-foreground" />}
                  <span className="text-sm font-semibold text-foreground">{goal.label}</span>
                </div>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  {goal.progress}/{goal.target}
                </span>
              </div>
              <Progress
                value={pct}
                className={`h-1.5 ${goal.completed ? "bg-emerald-500/20" : "bg-muted"}`}
              />
              {!goal.completed && (
                <button
                  onClick={() =>
                    updateProgress({ userId, data: { goalType: goal.goalType, increment: 1 } })
                  }
                  className="mt-2 text-[10px] font-bold text-primary uppercase tracking-widest hover:text-primary/80 transition-colors"
                >
                  + Log Progress
                </button>
              )}
              {goal.completed && (
                <p className="mt-2 text-[10px] font-bold text-emerald-500 uppercase tracking-widest flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Completed
                </p>
              )}
            </motion.div>
          );
        })}
        {allDone && (
          <p className="text-center text-[11px] font-bold text-emerald-500 uppercase tracking-widest py-1">
            All goals complete — streak maintained!
          </p>
        )}
      </CardContent>
    </Card>
  );
}
