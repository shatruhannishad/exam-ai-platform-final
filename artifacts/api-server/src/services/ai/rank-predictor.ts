export interface RankPredictorInput {
  userId: string;
  targetExam: string;
  currentAccuracy: number;
  testsAttempted: number;
  xp: number;
  weakAreas: string[];
}

export interface RankPredictionOutput {
  predictedRankMin: number;
  predictedRankMax: number;
  percentile: number;
  confidence: number;
  explanation: string;
  improvementNeeded: string;
  examReadinessScore: number;
}

export async function predictRank(input: RankPredictorInput): Promise<RankPredictionOutput> {
  // Stub implementation — replace with OpenAI/Gemini API call when API key is available
  // Uses a simple heuristic based on accuracy, tests attempted and XP
  const accuracy = Math.min(100, input.currentAccuracy);
  const examReadinessScore = Math.round(
    accuracy * 0.5 + Math.min(input.testsAttempted * 2, 30) + Math.min(input.xp / 500, 20)
  );

  const percentile = Math.round(Math.min(99, examReadinessScore * 0.95));
  const totalCandidates = 1_000_000;
  const midRank = Math.round(totalCandidates * (1 - percentile / 100));
  const spread = Math.round(midRank * 0.15);

  return {
    predictedRankMin: Math.max(1, midRank - spread),
    predictedRankMax: midRank + spread,
    percentile,
    confidence: 0.72,
    explanation: `Based on your current accuracy (${Math.round(accuracy)}%), ${input.testsAttempted} mock tests, and performance trends, you are projected to score in the ${percentile}th percentile. Your weak areas in ${input.weakAreas.slice(0, 2).join(" and ")} are the primary factors limiting your rank.`,
    improvementNeeded:
      examReadinessScore >= 80
        ? "You are well-prepared. Focus on consistency and speed."
        : examReadinessScore >= 60
          ? "Improve accuracy by 10% and attempt 3 more full mock tests to climb significantly."
          : "Dedicate 2-3 hours daily to your weak subjects. Aim for 70% accuracy before the exam.",
    examReadinessScore,
  };
}
