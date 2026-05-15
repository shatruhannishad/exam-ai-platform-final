export interface DoubtSolverInput {
  question: string;
  subject?: string;
  context?: string;
  userId: string;
}

export interface DoubtSolverOutput {
  answer: string;
  explanation: string;
  relatedTopics: string[];
  confidence: number;
}

export async function solveDoubt(input: DoubtSolverInput): Promise<DoubtSolverOutput> {
  // Stub implementation — replace with OpenAI/Gemini API call when API key is available
  return {
    answer: `The answer to "${input.question.slice(0, 60)}..." is derived from core ${input.subject ?? "subject"} principles.`,
    explanation:
      "This is a stub explanation. When an AI provider is configured, a detailed step-by-step explanation will appear here covering the concept, formula, or rule involved and how to apply it systematically.",
    relatedTopics: [
      input.subject ?? "General Knowledge",
      "Problem Solving Techniques",
      "Previous Year Questions",
    ],
    confidence: 0.87,
  };
}
