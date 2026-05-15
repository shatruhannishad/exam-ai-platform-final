export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first-test",
    title: "First Step",
    description: "Complete your first mock test",
    icon: "rocket",
  },
  {
    id: "streak-3",
    title: "On a Roll",
    description: "Maintain a 3-day study streak",
    icon: "flame",
  },
  {
    id: "streak-7",
    title: "Week Warrior",
    description: "Maintain a 7-day study streak",
    icon: "flame",
  },
  {
    id: "streak-10",
    title: "Unstoppable",
    description: "Maintain a 10-day study streak",
    icon: "zap",
  },
  {
    id: "top-100",
    title: "Top 100",
    description: "Reach the top 100 on the global leaderboard",
    icon: "trophy",
  },
  {
    id: "top-10",
    title: "Elite",
    description: "Reach the top 10 on the global leaderboard",
    icon: "crown",
  },
  {
    id: "perfect-score",
    title: "Perfect Score",
    description: "Achieve 100% accuracy on a mock test",
    icon: "target",
  },
  {
    id: "speed-runner",
    title: "Speed Runner",
    description: "Complete a test in under 50% of the time limit",
    icon: "timer",
  },
  {
    id: "test-veteran",
    title: "Veteran",
    description: "Complete 10 mock tests",
    icon: "shield",
  },
  {
    id: "test-champion",
    title: "Champion",
    description: "Complete 50 mock tests",
    icon: "star",
  },
];

export const ACHIEVEMENT_MAP = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));
