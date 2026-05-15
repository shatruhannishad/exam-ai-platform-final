export interface WeakAreaInput {
  userId: string;
  recentResults: Array<{
    subject: string;
    accuracy: number;
    totalQuestions: number;
  }>;
}

export interface WeakArea {
  subject: string;
  accuracy: number;
  severity: "critical" | "moderate" | "minor";
  recommendedAction: string;
  estimatedImprovementDays: number;
}

export interface WeakAreaOutput {
  weakAreas: WeakArea[];
  overallReadiness: number;
  topPriority: string;
  improvementTip: string;
}

function classify(accuracy: number): "critical" | "moderate" | "minor" {
  if (accuracy < 40) return "critical";
  if (accuracy < 60) return "moderate";
  return "minor";
}

export async function analyzeWeakAreas(input: WeakAreaInput): Promise<WeakAreaOutput> {
  // Stub implementation — replace with OpenAI/Gemini API call when API key is available
  const sorted = [...input.recentResults].sort((a, b) => a.accuracy - b.accuracy);
  const weak = sorted.slice(0, 3).map((r) => ({
    subject: r.subject,
    accuracy: Math.round(r.accuracy),
    severity: classify(r.accuracy),
    recommendedAction:
      r.accuracy < 40
        ? `Restart fundamentals for ${r.subject} — attempt easier questions first`
        : r.accuracy < 60
          ? `Practise 20 questions daily in ${r.subject} with timed drills`
          : `Review edge cases in ${r.subject} to push accuracy above 70%`,
    estimatedImprovementDays: r.accuracy < 40 ? 21 : r.accuracy < 60 ? 14 : 7,
  }));

  if (weak.length === 0) {
    const defaults = ["Quantitative Aptitude", "English Grammar", "Current Affairs"];
    defaults.forEach((subject, i) => {
      weak.push({
        subject,
        accuracy: 55 - i * 8,
        severity: classify(55 - i * 8),
        recommendedAction: `Strengthen ${subject} with targeted practice sessions`,
        estimatedImprovementDays: 10 + i * 5,
      });
    });
  }

  const overallReadiness = input.recentResults.length > 0
    ? Math.round(input.recentResults.reduce((sum, r) => sum + r.accuracy, 0) / input.recentResults.length)
    : 55;

  return {
    weakAreas: weak,
    overallReadiness,
    topPriority: weak[0]?.subject ?? "Quantitative Aptitude",
    improvementTip:
      "Focus on your weakest subject for 45 minutes daily. Consistent short sessions outperform long occasional marathons.",
  };
}
