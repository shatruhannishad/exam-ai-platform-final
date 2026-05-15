import { useGetWeakAreas, getGetWeakAreasQueryKey, generateStudyPlan } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BrainCircuit, AlertTriangle, Clock, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useFeatureAccess } from "@/lib/use-feature-access";
import { UpgradePrompt } from "@/components/UpgradePrompt";
import { Progress } from "@/components/ui/progress";

function getResourceLink(subject: string, action: string): string {
  const text = `${subject} ${action}`.toLowerCase();
  if (/notes|read|pdf|revision|history|polity|geography|gk|static|current affairs/i.test(text)) {
    return "/notes";
  }
  return "/mock-tests";
}

interface AiInsightsCardProps {
  userId: string;
  examReadiness: number;
}

const SEVERITY_CONFIG = {
  critical: { label: "Critical", className: "bg-destructive/10 text-destructive border-destructive/20" },
  moderate: { label: "Moderate", className: "bg-amber-500/10 text-amber-500 border-amber-500/20" },
  minor: { label: "Minor", className: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
};

export function AiInsightsCard({ userId, examReadiness }: AiInsightsCardProps) {
  const { canAccess } = useFeatureAccess("ai-recommendations");

  const { data: weakAreaData, isLoading: weakLoading } = useGetWeakAreas(userId, {
    query: {
      enabled: !!userId && canAccess,
      queryKey: getGetWeakAreasQueryKey(userId),
    },
  });

  const { data: studyPlan, isLoading: planLoading } = useQuery({
    queryKey: ["ai-study-plan", userId],
    enabled: !!userId && canAccess && !!weakAreaData,
    queryFn: () =>
      generateStudyPlan({
        userId,
        targetExam: "SSC CGL",
        weakAreas: weakAreaData?.weakAreas.map((w) => w.subject) ?? [],
        dailyHoursAvailable: 2,
      }),
  });

  const isLoading = weakLoading || planLoading;

  const actionCards = weakAreaData?.weakAreas.slice(0, 3).map((area) => {
    const planTask = studyPlan?.plan.find(
      (t) => t.subject.toLowerCase().includes(area.subject.toLowerCase()) ||
             area.subject.toLowerCase().includes(t.topic.toLowerCase())
    );
    return {
      subject: area.subject,
      severity: area.severity,
      accuracy: area.accuracy,
      action: planTask?.action ?? area.recommendedAction,
      estimatedMinutes: planTask?.estimatedMinutes ?? area.estimatedImprovementDays * 45,
      priority: planTask?.priority ?? (area.severity === "critical" ? "high" : area.severity === "moderate" ? "medium" : "low"),
    };
  }) ?? [];

  return (
    <Card className="border-primary/30 bg-primary/5 glass-card shadow-lg shadow-primary/5 relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-10">
        <BrainCircuit className="h-24 w-24 text-primary" />
      </div>
      <CardHeader className="relative z-10">
        <CardTitle className="flex items-center gap-2 text-primary text-lg uppercase tracking-wider font-bold">
          <BrainCircuit className="h-5 w-5" /> AI Telemetry
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 relative z-10">
        {canAccess ? (
          <>
            <div>
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest mb-3">
                <span className="text-muted-foreground">Combat Readiness</span>
                <span className="text-foreground">{Math.round(examReadiness)}%</span>
              </div>
              <div className="h-3 bg-primary/20 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${examReadiness}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="h-full bg-primary rounded-full"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 w-full rounded-xl" />
                ))}
              </div>
            ) : actionCards.length > 0 ? (
              <div>
                <h4 className="text-[10px] font-bold mb-3 text-muted-foreground uppercase tracking-widest">
                  Tactical Directives — Weak Areas
                </h4>
                <div className="space-y-3">
                  {actionCards.map((card, i) => {
                    const sev = SEVERITY_CONFIG[card.severity as keyof typeof SEVERITY_CONFIG] ?? SEVERITY_CONFIG.minor;
                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="p-3 rounded-xl bg-card/50 border border-border/50 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span className="text-sm font-bold text-foreground">{card.subject}</span>
                          </div>
                          <Badge variant="outline" className={`${sev.className} text-[9px] font-bold px-1.5 py-0.5 uppercase tracking-widest`}>
                            {sev.label}
                          </Badge>
                        </div>
                        <div className="pl-5 space-y-1.5">
                          <p className="text-[11px] text-muted-foreground leading-snug">
                            {card.action}
                          </p>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-semibold">
                              <Clock className="h-3 w-3" />
                              ~{card.estimatedMinutes} min
                            </div>
                            <Link
                              href={getResourceLink(card.subject, card.action)}
                              className="flex items-center gap-1 text-[10px] font-bold text-primary uppercase tracking-widest hover:text-primary/80 transition-colors"
                            >
                              Start Now <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        </div>
                        <div className="pl-5">
                          <div className="flex justify-between text-[9px] text-muted-foreground font-semibold mb-1 uppercase tracking-widest">
                            <span>Current accuracy</span>
                            <span>{Math.round(card.accuracy)}%</span>
                          </div>
                          <Progress value={card.accuracy} className="h-1 bg-muted" />
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div>
                <h4 className="text-[10px] font-bold mb-3 text-muted-foreground uppercase tracking-widest">Tactical Directives</h4>
                <p className="text-sm text-muted-foreground">Complete at least one mock test to receive personalised weak-area analysis.</p>
              </div>
            )}

            {weakAreaData?.improvementTip && (
              <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
                <p className="text-[11px] text-primary/80 leading-relaxed font-medium">{weakAreaData.improvementTip}</p>
              </div>
            )}

            {studyPlan && (
              <div>
                <h4 className="text-[10px] font-bold mb-2 text-muted-foreground uppercase tracking-widest">Weekly Targets</h4>
                <ul className="space-y-1.5">
                  {studyPlan.weeklyTargets.slice(0, 3).map((target, i) => (
                    <li key={i} className="flex items-start gap-2 text-[11px] text-muted-foreground">
                      <div className="h-1.5 w-1.5 rounded-sm bg-primary mt-1.5 shrink-0" />
                      {target}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <UpgradePrompt feature="ai-recommendations" />
        )}
      </CardContent>
    </Card>
  );
}
