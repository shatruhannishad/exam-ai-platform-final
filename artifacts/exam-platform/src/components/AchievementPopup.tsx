import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Trophy, X, TrendingUp, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ACHIEVEMENT_MAP } from "@/components/AchievementBadge";
import {
  Rocket, Flame, Target, Timer, Shield, Star, Crown,
} from "lucide-react";
import { cn } from "@/lib/utils";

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

const COLOR_MAP: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  "first-test":     { bg: "bg-sky-500/15",     border: "border-sky-500/40",     text: "text-sky-300",     glow: "shadow-sky-500/30" },
  "streak-3":       { bg: "bg-orange-500/15",   border: "border-orange-500/40",  text: "text-orange-300",  glow: "shadow-orange-500/30" },
  "streak-7":       { bg: "bg-orange-500/15",   border: "border-orange-500/40",  text: "text-orange-300",  glow: "shadow-orange-500/30" },
  "streak-10":      { bg: "bg-yellow-500/15",   border: "border-yellow-500/40",  text: "text-yellow-300",  glow: "shadow-yellow-500/30" },
  "top-100":        { bg: "bg-amber-500/15",    border: "border-amber-500/40",   text: "text-amber-300",   glow: "shadow-amber-500/30" },
  "top-10":         { bg: "bg-amber-400/15",    border: "border-amber-400/40",   text: "text-amber-200",   glow: "shadow-amber-400/30" },
  "perfect-score":  { bg: "bg-emerald-500/15",  border: "border-emerald-500/40", text: "text-emerald-300", glow: "shadow-emerald-500/30" },
  "speed-runner":   { bg: "bg-violet-500/15",   border: "border-violet-500/40",  text: "text-violet-300",  glow: "shadow-violet-500/30" },
  "test-veteran":   { bg: "bg-blue-500/15",     border: "border-blue-500/40",    text: "text-blue-300",    glow: "shadow-blue-500/30" },
  "test-champion":  { bg: "bg-rose-500/15",     border: "border-rose-500/40",    text: "text-rose-300",    glow: "shadow-rose-500/30" },
};

const FALLBACK_COLOR = { bg: "bg-primary/15", border: "border-primary/40", text: "text-primary", glow: "shadow-primary/30" };

// Floating particle dots
function Particles() {
  const dots = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    size: 3 + Math.random() * 5,
    delay: Math.random() * 1.2,
    color: ["#818cf8", "#a78bfa", "#f472b6", "#fb923c", "#34d399", "#60a5fa"][i % 6],
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none rounded-2xl">
      {dots.map((d) => (
        <motion.div
          key={d.id}
          className="absolute bottom-0 rounded-full"
          style={{ left: `${d.x}%`, width: d.size, height: d.size, background: d.color }}
          initial={{ y: 0, opacity: 0 }}
          animate={{
            y: [0, -(120 + Math.random() * 180)],
            opacity: [0, 0.9, 0],
            x: [(Math.random() - 0.5) * 30, (Math.random() - 0.5) * 60],
          }}
          transition={{ duration: 1.8 + Math.random() * 1.2, delay: d.delay, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

export interface AchievementPopupPayload {
  achievements: Array<{ id: string; title: string; description: string; icon: string }>;
  xpGained: number;
  rank?: number | null;
  score: number;
  totalQuestions: number;
  accuracy: number;
}

interface AchievementPopupProps {
  payload: AchievementPopupPayload | null;
  onClose: () => void;
}

function useCountUp(target: number, duration = 1200, active = true) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active || target === 0) return;
    const start = Date.now();
    const tick = () => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [target, duration, active]);
  return value;
}

const AUTO_DISMISS_MS = 7000;

export function AchievementPopup({ payload, onClose }: AchievementPopupProps) {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(100);
  const xpCount = useCountUp(payload?.xpGained ?? 0, 1000, visible);

  useEffect(() => {
    if (payload) {
      const t = setTimeout(() => setVisible(true), 80);
      return () => clearTimeout(t);
    }
    setVisible(false);
    setProgress(100);
    return undefined;
  }, [payload]);

  const handleClose = useCallback(() => {
    setVisible(false);
    setTimeout(onClose, 350);
  }, [onClose]);

  // Auto-dismiss after AUTO_DISMISS_MS, with animated progress bar
  useEffect(() => {
    if (!visible) return;
    const start = Date.now();
    let raf: number;
    const tick = () => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, 1 - elapsed / AUTO_DISMISS_MS);
      setProgress(remaining * 100);
      if (elapsed < AUTO_DISMISS_MS) {
        raf = requestAnimationFrame(tick);
      } else {
        handleClose();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visible, handleClose]);

  return (
    <AnimatePresence>
      {payload && visible && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            onClick={handleClose}
          />

          {/* Card */}
          <motion.div
            className="relative z-10 w-full max-w-lg"
            initial={{ scale: 0.85, opacity: 0, y: 32 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 16 }}
            transition={{ type: "spring", stiffness: 380, damping: 28, delay: 0.05 }}
          >
            <div className="relative bg-card/95 border border-primary/30 rounded-2xl shadow-2xl shadow-primary/20 overflow-hidden">
              <Particles />

              {/* Glow strip */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 via-primary to-sky-500" />

              <div className="relative z-10 p-8">
                {/* Header */}
                <motion.div
                  className="text-center mb-8"
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Sparkles className="h-5 w-5 text-amber-400" />
                    <span className="text-xs font-black uppercase tracking-[0.2em] text-amber-400">Achievement Unlocked</span>
                    <Sparkles className="h-5 w-5 text-amber-400" />
                  </div>
                  <h2 className="text-3xl font-black tracking-tight text-foreground leading-tight">
                    {payload.achievements.length === 1
                      ? payload.achievements[0].title
                      : `${payload.achievements.length} Badges Earned`}
                  </h2>
                </motion.div>

                {/* Achievement cards */}
                <motion.div
                  className={cn(
                    "grid gap-3 mb-8",
                    payload.achievements.length === 1 ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2",
                  )}
                  variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
                  initial="hidden"
                  animate="visible"
                >
                  {payload.achievements.map((a) => {
                    const def = ACHIEVEMENT_MAP.get(a.id) ?? a;
                    const IconComp = ICON_MAP[def.icon] ?? Star;
                    const colors = COLOR_MAP[a.id] ?? FALLBACK_COLOR;
                    return (
                      <motion.div
                        key={a.id}
                        variants={{
                          hidden: { opacity: 0, scale: 0.7, y: 16 },
                          visible: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 320, damping: 22 } },
                        }}
                        className={cn(
                          "flex items-center gap-4 p-4 rounded-xl border shadow-lg",
                          colors.bg, colors.border, `shadow-${colors.glow}`,
                        )}
                      >
                        <div className={cn("h-14 w-14 rounded-xl flex items-center justify-center shrink-0 border shadow-inner", colors.bg, colors.border)}>
                          <IconComp className={cn("h-7 w-7", colors.text)} />
                        </div>
                        <div>
                          <p className={cn("font-black text-base leading-tight", colors.text)}>{def.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{def.description}</p>
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>

                {/* Stats row */}
                <motion.div
                  className="grid grid-cols-3 gap-3 mb-8"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45 }}
                >
                  <div className="text-center bg-muted/20 rounded-xl p-3 border border-border/30">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <Zap className="h-3.5 w-3.5 text-amber-400" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">XP Gained</span>
                    </div>
                    <span className="text-2xl font-black text-amber-400 font-mono">+{xpCount}</span>
                  </div>
                  <div className="text-center bg-muted/20 rounded-xl p-3 border border-border/30">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <Target className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Accuracy</span>
                    </div>
                    <span className="text-2xl font-black text-emerald-400 font-mono">{payload.accuracy.toFixed(0)}%</span>
                  </div>
                  {payload.rank ? (
                    <div className="text-center bg-muted/20 rounded-xl p-3 border border-border/30">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <TrendingUp className="h-3.5 w-3.5 text-primary" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Global Rank</span>
                      </div>
                      <span className="text-2xl font-black text-primary font-mono">#{payload.rank}</span>
                    </div>
                  ) : (
                    <div className="text-center bg-muted/20 rounded-xl p-3 border border-border/30">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <Trophy className="h-3.5 w-3.5 text-primary" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Score</span>
                      </div>
                      <span className="text-2xl font-black text-primary font-mono">{payload.score}/{payload.totalQuestions}</span>
                    </div>
                  )}
                </motion.div>

                {/* CTA */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="space-y-3"
                >
                  <Button
                    onClick={handleClose}
                    className="w-full h-12 font-black uppercase tracking-widest text-sm bg-primary hover:bg-primary/90 shadow-lg shadow-primary/30"
                    data-testid="btn-close-achievement-popup"
                  >
                    Continue to Results
                  </Button>
                  {/* Auto-dismiss progress bar */}
                  <div className="w-full h-1 rounded-full bg-muted/40 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary/50 transition-none"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </motion.div>
              </div>

              {/* Close */}
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 z-20 h-8 w-8 rounded-full bg-muted/30 hover:bg-muted/60 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Session storage helpers ──────────────────────────────────────────────────

const POPUP_KEY = (resultId: string) => `achievement-popup-${resultId}`;

export function storeAchievementPopup(resultId: string, payload: AchievementPopupPayload) {
  try {
    sessionStorage.setItem(POPUP_KEY(resultId), JSON.stringify(payload));
  } catch {
    // storage unavailable
  }
}

export function consumeAchievementPopup(resultId: string): AchievementPopupPayload | null {
  try {
    const raw = sessionStorage.getItem(POPUP_KEY(resultId));
    if (!raw) return null;
    sessionStorage.removeItem(POPUP_KEY(resultId));
    return JSON.parse(raw) as AchievementPopupPayload;
  } catch {
    return null;
  }
}
