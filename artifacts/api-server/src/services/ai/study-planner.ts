export interface StudyPlannerInput {
  userId: string;
  targetExam: string;
  examDate?: string;
  weakAreas: string[];
  dailyHoursAvailable: number;
}

export interface StudyTask {
  topic: string;
  subject: string;
  action: string;
  estimatedMinutes: number;
  priority: "high" | "medium" | "low";
  resourceLink?: string;
}

export interface StudyPlannerOutput {
  plan: StudyTask[];
  dailyGoalMinutes: number;
  focusArea: string;
  weeklyTargets: string[];
}

export async function generateStudyPlan(input: StudyPlannerInput): Promise<StudyPlannerOutput> {
  // Stub implementation — replace with OpenAI/Gemini API call when API key is available
  const defaultTasks: StudyTask[] = [
    {
      topic: input.weakAreas[0] ?? "Quantitative Aptitude",
      subject: "Mathematics",
      action: "Complete 30 practice questions focusing on speed and accuracy",
      estimatedMinutes: 45,
      priority: "high",
      resourceLink: "/mock-tests",
    },
    {
      topic: input.weakAreas[1] ?? "English Comprehension",
      subject: "English",
      action: "Read 2 comprehension passages and attempt inference questions",
      estimatedMinutes: 30,
      priority: "high",
      resourceLink: "/notes",
    },
    {
      topic: "Current Affairs",
      subject: "General Awareness",
      action: "Review last 3 months of current affairs notes",
      estimatedMinutes: 20,
      priority: "medium",
      resourceLink: "/notes",
    },
    {
      topic: "Reasoning Ability",
      subject: "Logical Reasoning",
      action: "Attempt 1 full mock test section under timed conditions",
      estimatedMinutes: input.dailyHoursAvailable * 60 - 95,
      priority: "medium",
      resourceLink: "/mock-tests",
    },
  ];

  return {
    plan: defaultTasks.filter((t) => t.estimatedMinutes > 0),
    dailyGoalMinutes: input.dailyHoursAvailable * 60,
    focusArea: input.weakAreas[0] ?? "Quantitative Aptitude",
    weeklyTargets: [
      `Complete 3 full ${input.targetExam} mock tests`,
      `Revise all weak areas: ${input.weakAreas.slice(0, 2).join(", ")}`,
      "Achieve 70%+ accuracy on practice questions",
      "Review current affairs for the past month",
    ],
  };
}
