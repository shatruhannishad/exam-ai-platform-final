import { Router, type IRouter } from "express";
import { db, leaderboardTable, questionsTable, mockTestsTable, quizResultsTable, usersTable } from "@workspace/db";
import { sql, eq, gte } from "drizzle-orm";
import {
  GetPlatformStatsResponse,
  GetUserDashboardStatsParams,
  GetUserDashboardStatsResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/stats/platform", async (_req, res): Promise<void> => {
  const [usersResult] = await db.select({ count: sql<number>`count(*)` }).from(leaderboardTable);
  const [questionsResult] = await db.select({ count: sql<number>`count(*)` }).from(questionsTable);
  const [testsResult] = await db.select({ count: sql<number>`count(*)` }).from(mockTestsTable);
  const [premiumResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(leaderboardTable)
    .where(eq(leaderboardTable.isPremium, true));
  const [attemptsResult] = await db.select({ count: sql<number>`count(*)` }).from(quizResultsTable);

  const totalUsers = Number(usersResult?.count ?? 0);
  const totalPremiumUsers = Number(premiumResult?.count ?? 0);
  const testsAttempted = Number(attemptsResult?.count ?? 0);

  const stats = {
    totalUsers,
    totalTests: Number(testsResult?.count ?? 0),
    totalQuestions: Number(questionsResult?.count ?? 0),
    totalPremiumUsers,
    successRate: 78.5,
    activeStudents: totalUsers,
    testsAttempted,
    premiumSubscribers: totalPremiumUsers,
  };

  res.json(GetPlatformStatsResponse.parse(stats));
});

router.get("/stats/dashboard/:userId", requireAuth, async (req, res): Promise<void> => {
  const params = GetUserDashboardStatsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { userId } = params.data;
  const authenticatedUserId = res.locals["userId"] as string;

  // Enforce self-access or admin
  if (userId !== authenticatedUserId) {
    const [authUser] = await db
      .select({ role: usersTable.role })
      .from(usersTable)
      .where(eq(usersTable.id, authenticatedUserId));
    if (!authUser || authUser.role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
  }

  const [leaderboardEntry] = await db
    .select()
    .from(leaderboardTable)
    .where(eq(leaderboardTable.userId, userId));

  const allUsers = await db
    .select({ userId: leaderboardTable.userId, xp: leaderboardTable.xp })
    .from(leaderboardTable)
    .orderBy(sql`${leaderboardTable.xp} desc`);

  const rank = allUsers.findIndex((u) => u.userId === userId) + 1;

  const recentResults = await db
    .select()
    .from(quizResultsTable)
    .where(eq(quizResultsTable.userId, userId))
    .orderBy(sql`${quizResultsTable.createdAt} desc`)
    .limit(5);

  const subjectPerformance = recentResults.length > 0
    ? (recentResults[0].subjectWise as Array<{ subject: string; correct: number; total: number; accuracy: number }>)
    : [];

  const weeklyActivity = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({
    day,
    testsAttempted: Math.floor(Math.random() * 3),
    timeSpent: Math.floor(Math.random() * 120),
  }));

  // Check if caller has an active premium subscription to gate AI features
  const [userRecord] = await db
    .select({ isPremium: usersTable.isPremium, premiumExpiry: usersTable.premiumExpiry })
    .from(usersTable)
    .where(eq(usersTable.id, userId));
  const isActivePremium =
    !!(userRecord?.isPremium && userRecord.premiumExpiry && userRecord.premiumExpiry > new Date());

  const dashboardStats = {
    userId,
    xp: leaderboardEntry?.xp ?? 0,
    rank: rank || 1,
    streak: leaderboardEntry?.streak ?? 0,
    testsAttempted: leaderboardEntry?.testsAttempted ?? 0,
    accuracy: leaderboardEntry?.accuracy ?? 0,
    subjectPerformance,
    recentResults: recentResults.map((r) => ({
      ...r,
      subjectWise: r.subjectWise as Array<{ subject: string; correct: number; total: number; accuracy: number }>,
      createdAt: r.createdAt.toISOString(),
    })),
    weeklyActivity,
    // Premium-only: weak areas and AI recommendations are omitted for non-premium users
    weakAreas: isActivePremium
      ? ["Quantitative Aptitude", "English Grammar", "Current Affairs"]
      : [],
    examReadiness: Math.min(95, (leaderboardEntry?.accuracy ?? 0) * 1.2),
    aiRecommendations: isActivePremium
      ? [
          "Focus on Reasoning - your weakest area this week",
          "Attempt 2 full mock tests before the exam",
          "Review previous year papers for pattern analysis",
        ]
      : [],
  };

  res.json(GetUserDashboardStatsResponse.parse(dashboardStats));
});

router.get("/stats/activity/:userId", requireAuth, async (req, res): Promise<void> => {
  const { userId } = req.params;
  const callerId = res.locals["userId"] as string;
  if (userId !== callerId) {
    const [authUser] = await db
      .select({ role: usersTable.role })
      .from(usersTable)
      .where(eq(usersTable.id, callerId));
    if (!authUser || authUser.role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
  }
  const daysParam = parseInt((req.query.days as string) || "90", 10);
  const days = Math.min(365, Math.max(7, isNaN(daysParam) ? 90 : daysParam));

  const since = new Date();
  since.setDate(since.getDate() - days);
  since.setHours(0, 0, 0, 0);

  const rows = await db
    .select({
      date: sql<string>`to_char(${quizResultsTable.createdAt}, 'YYYY-MM-DD')`,
      count: sql<number>`count(*)`,
    })
    .from(quizResultsTable)
    .where(
      sql`${quizResultsTable.userId} = ${userId} AND ${quizResultsTable.createdAt} >= ${since}`
    )
    .groupBy(sql`to_char(${quizResultsTable.createdAt}, 'YYYY-MM-DD')`)
    .orderBy(sql`to_char(${quizResultsTable.createdAt}, 'YYYY-MM-DD')`);

  res.json(rows.map((r) => ({ date: r.date, count: Number(r.count) })));
});

export default router;
