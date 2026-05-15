import { Lock, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ReactNode } from "react";

const FEATURE_DESCRIPTIONS: Record<string, { title: string; description: string }> = {
  "premium-mock-tests": {
    title: "Premium Mock Tests",
    description: "Access past year papers, sectional tests, and unlimited full-length mock tests.",
  },
  "premium-notes": {
    title: "Premium Study Material",
    description: "Download comprehensive notes, PDFs, and curated study material for all exams.",
  },
  "ai-recommendations": {
    title: "AI-Powered Insights",
    description: "Get personalised weak topic analysis and AI-driven study recommendations.",
  },
  "advanced-analytics": {
    title: "Advanced Analytics",
    description: "Deep dive into your performance trends, accuracy charts, and subject mastery.",
  },
  "premium-test-results": {
    title: "Premium Test Results",
    description: "Detailed result analysis with subject-wise breakdown, time analytics, and AI insights is available for premium members.",
  },
};

interface UpgradePromptProps {
  feature: string;
  children?: ReactNode;
  className?: string;
  compact?: boolean;
}

export function UpgradePrompt({ feature, children, className = "", compact = false }: UpgradePromptProps) {
  const meta = FEATURE_DESCRIPTIONS[feature] ?? {
    title: "Premium Feature",
    description: "Upgrade to ExamAI Premium to unlock this feature.",
  };

  if (compact) {
    return (
      <div className={`flex items-center gap-3 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 ${className}`}>
        <Lock className="h-4 w-4 shrink-0 text-primary" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">{meta.title}</p>
          <p className="text-xs text-muted-foreground truncate">{meta.description}</p>
        </div>
        <Link href="/subscription">
          <Button size="sm" className="shrink-0 h-8 px-3 text-xs font-bold">Upgrade</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className={`relative flex flex-col items-center justify-center rounded-xl border border-primary/20 bg-card/60 backdrop-blur-sm p-10 text-center ${className}`}>
      {children && (
        <div className="absolute inset-0 overflow-hidden rounded-xl opacity-10 pointer-events-none select-none">
          {children}
        </div>
      )}
      <div className="relative z-10 flex flex-col items-center gap-4 max-w-sm mx-auto">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 border border-primary/20">
          <Lock className="h-6 w-6 text-primary" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-bold tracking-tight">{meta.title}</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{meta.description}</p>
        </div>
        <Link href="/subscription">
          <Button className="h-11 px-8 font-bold gap-2 shadow-sm">
            <Zap className="h-4 w-4" />
            Upgrade to Premium
          </Button>
        </Link>
        <p className="text-xs text-muted-foreground">
          7-day free trial available · Cancel anytime
        </p>
      </div>
    </div>
  );
}
