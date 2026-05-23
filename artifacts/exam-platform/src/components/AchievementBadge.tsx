import { Rocket, Flame, Zap, Trophy, Crown, Target, Timer, Shield, Star } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export const ACHIEVEMENTS_CONFIG: AchievementDef[] = [
  { id: "first-test", title: "First Step", description: "Complete your first mock test", icon: "rocket" },
  { id: "streak-3", title: "On a Roll", description: "Maintain a 3-day study streak", icon: "flame" },
  { id: "streak-7", title: "Week Warrior", description: "Maintain a 7-day study streak", icon: "flame" },
  { id: "streak-10", title: "Unstoppable", description: "Maintain a 10-day study streak", icon: "zap" },
  { id: "top-100", title: "Top 100", description: "Reach the top 100 on the global leaderboard", icon: "trophy" },
  { id: "top-10", title: "Elite", description: "Reach the top 10 on the global leaderboard", icon: "crown" },
  { id: "perfect-score", title: "Perfect Score", description: "Achieve 100% accuracy on a mock test", icon: "target" },
  { id: "speed-runner", title: "Speed Runner", description: "Complete a test in under 50% of the time limit", icon: "timer" },
  { id: "test-veteran", title: "Veteran", description: "Complete 10 mock tests", icon: "shield" },
  { id: "test-champion", title: "Champion", description: "Complete 50 mock tests", icon: "star" },
];

export const ACHIEVEMENT_MAP = new Map(ACHIEVEMENTS_CONFIG.map((a) => [a.id, a]));

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  rocket: Rocket,
  flame: Flame,
  zap: Zap,
  trophy: Trophy,
  crown: Crown,
  target: Target,
  timer: Timer,
  shield: Shield,
  star: Star,
};

const COLOR_MAP: Record<string, string> = {
  "first-test": "text-sky-400 bg-sky-400/10 border-sky-400/20",
  "streak-3": "text-orange-400 bg-orange-400/10 border-orange-400/20",
  "streak-7": "text-orange-500 bg-orange-500/10 border-orange-500/20",
  "streak-10": "text-yellow-400 bg-yellow-400/10 border-yellow-400/20",
  "top-100": "text-amber-500 bg-amber-500/10 border-amber-500/20",
  "top-10": "text-amber-400 bg-amber-400/10 border-amber-400/20",
  "perfect-score": "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
  "speed-runner": "text-violet-400 bg-violet-400/10 border-violet-400/20",
  "test-veteran": "text-blue-400 bg-blue-400/10 border-blue-400/20",
  "test-champion": "text-rose-400 bg-rose-400/10 border-rose-400/20",
};

interface AchievementBadgeProps {
  achievementId: string;
  size?: "sm" | "md" | "lg";
  showTooltip?: boolean;
  className?: string;
}

export function AchievementBadge({
  achievementId,
  size = "sm",
  showTooltip = true,
  className,
}: AchievementBadgeProps) {
  const def = ACHIEVEMENT_MAP.get(achievementId);
  if (!def) return null;

  const IconComp = ICON_MAP[def.icon] ?? Star;
  const colorClass = COLOR_MAP[achievementId] ?? "text-muted-foreground bg-muted/20 border-border/50";

  const sizeClass = {
    sm: "h-6 w-6 text-[10px]",
    md: "h-8 w-8 text-xs",
    lg: "h-10 w-10 text-sm",
  }[size];

  const iconSizeClass = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
    lg: "h-5 w-5",
  }[size];

  const badge = (
    <div
      className={cn(
        "rounded-full border flex items-center justify-center shrink-0",
        sizeClass,
        colorClass,
        className
      )}
      aria-label={def.title}
    >
      <IconComp className={iconSizeClass} />
    </div>
  );

  if (!showTooltip) return badge;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{badge}</TooltipTrigger>
        <TooltipContent side="top" className="max-w-[160px] text-center">
          <p className="font-bold text-xs">{def.title}</p>
          <p className="text-[10px] text-muted-foreground">{def.description}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

interface AchievementRowProps {
  achievementIds: string[];
  max?: number;
}

export function AchievementRow({ achievementIds, max = 3 }: AchievementRowProps) {
  if (!Array.isArray(achievementIds) || !achievementIds.length) return null;
  const visible = achievementIds.slice(0, max);
  const extra = achievementIds.length - visible.length;

  return (
    <div className="flex items-center gap-1">
      {visible.map((id) => (
        <AchievementBadge key={id} achievementId={id} size="sm" />
      ))}
      {extra > 0 && (
        <span className="text-[10px] font-bold text-muted-foreground">+{extra}</span>
      )}
    </div>
  );
}
