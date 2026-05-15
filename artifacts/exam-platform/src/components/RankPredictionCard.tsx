import { useGetRankPrediction, getGetRankPredictionQueryKey } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Crosshair, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

interface RankPredictionCardProps {
  userId: string;
}

export function RankPredictionCard({ userId }: RankPredictionCardProps) {
  const { data, isLoading } = useGetRankPrediction(userId, {
    query: {
      enabled: !!userId,
      queryKey: getGetRankPredictionQueryKey(userId),
    },
  });

  if (isLoading) {
    return (
      <Card className="glass-card border-border/50 shadow-md">
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-12 w-full rounded-lg" />
          <Skeleton className="h-8 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  if (!data) return null;

  const confidencePct = Math.round(data.confidence * 100);

  return (
    <Card className="glass-card border-border/50 shadow-md relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5">
        <TrendingUp className="h-24 w-24 text-primary" />
      </div>
      <CardHeader className="pb-2 relative z-10">
        <CardTitle className="text-lg uppercase tracking-wider font-bold flex items-center gap-2">
          <Crosshair className="h-5 w-5 text-primary" /> Rank Prediction
        </CardTitle>
        <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">
          AI-estimated range — {confidencePct}% confidence
        </p>
      </CardHeader>
      <CardContent className="space-y-5 relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center justify-center gap-3 p-4 rounded-xl bg-primary/5 border border-primary/20"
        >
          <div className="text-center">
            <div className="text-3xl font-black font-mono tracking-tight text-primary">
              #{data.predictedRankMin.toLocaleString()}
            </div>
            <div className="text-[9px] text-muted-foreground uppercase font-bold tracking-widest mt-1">Min Rank</div>
          </div>
          <div className="text-muted-foreground font-bold text-lg">—</div>
          <div className="text-center">
            <div className="text-3xl font-black font-mono tracking-tight text-foreground">
              #{data.predictedRankMax.toLocaleString()}
            </div>
            <div className="text-[9px] text-muted-foreground uppercase font-bold tracking-widest mt-1">Max Rank</div>
          </div>
        </motion.div>

        <div>
          <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest mb-2">
            <span className="text-muted-foreground">Exam Readiness</span>
            <span className="text-foreground">{Math.round(data.examReadinessScore)}%</span>
          </div>
          <Progress value={data.examReadinessScore} className="h-2 bg-muted" />
        </div>

        <div>
          <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest mb-2">
            <span className="text-muted-foreground">Percentile</span>
            <span className={`${data.percentile >= 80 ? "text-emerald-500" : data.percentile >= 60 ? "text-amber-500" : "text-destructive"}`}>
              Top {100 - Math.round(data.percentile)}%
            </span>
          </div>
          <Progress value={data.percentile} className="h-2 bg-muted" />
        </div>

        <div className="p-3 rounded-xl bg-muted/20 border border-border/30">
          <p className="text-[11px] text-muted-foreground leading-relaxed">{data.improvementNeeded}</p>
        </div>
      </CardContent>
    </Card>
  );
}
