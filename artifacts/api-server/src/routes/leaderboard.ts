import { Router, type IRouter } from "express";
import { desc, eq, sql, gte, inArray } from "drizzle-orm";
import { db, leaderboardTable, quizResultsTable, userAchievementsTable } from "@workspace/db";
import { GetLeaderboardQueryParams, GetLeaderboardResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/leaderboard", async (req, res): Promise<void> => {
  const parsed = GetLeaderboardQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { limit, examCategory, period } = parsed.data;
  const safeLimit = limit ?? 10;

  let entries: Array<{
    rank: number;
    userId: string;
    displayName: string;
    photoURL: string | null;
    xp: number;
    testsAttempted: number;
    accuracy: number;
    streak: number;
    isPremium: boolean;
    examCategory: string | null;
    rankChange: number | null;
    achievements: string[];
  }> = [];

  const queryStart = process.env["NODE_ENV"] === "development" ? Date.now() : 0;

  if (!period || period === "all") {
    let query = db
      .select({
        userId: leaderboardTable.userId,
        displayName: leaderboardTable.displayName,
        photoURL: leaderboardTable.photoURL,
        xp: leaderboardTable.xp,
        testsAttempted: leaderboardTable.testsAttempted,
        accuracy: leaderboardTable.accuracy,
        streak: leaderboardTable.streak,
        isPremium: leaderboardTable.isPremium,
        examCategory: leaderboardTable.examCategory,
        previousRank: leaderboardTable.previousRank,
      })
      .from(leaderboardTable)
      .orderBy(desc(leaderboardTable.xp))
      .limit(safeLimit)
      .$dynamic();

    if (examCategory) {
      query = query.where(eq(leaderboardTable.examCategory, examCategory));
    }

    const rows = await query;

    const userIds = rows.map((r) => r.userId);
    const achievementsMap = await getAchievementsMap(userIds);

    entries = rows.map((r, i) => {
      const currentRank = i + 1;
      const rankChange = r.previousRank != null ? r.previousRank - currentRank : null;
      return {
        rank: currentRank,
        userId: r.userId,
        displayName: r.displayName,
        photoURL: r.photoURL ?? null,
        xp: r.xp,
        testsAttempted: r.testsAttempted,
        accuracy: r.accuracy,
        streak: r.streak,
        isPremium: r.isPremium,
        examCategory: r.examCategory ?? null,
        rankChange,
        achievements: achievementsMap.get(r.userId) ?? [],
      };
    });
  } else {
    const now = new Date();
    const cutoff = new Date(now);
    if (period === "weekly") {
      cutoff.setDate(now.getDate() - 7);
    } else {
      cutoff.setMonth(now.getMonth() - 1);
    }

    const periodResults = await db
      .select({
        userId: quizResultsTable.userId,
        score: quizResultsTable.score,
        correct: quizResultsTable.correct,
        wrong: quizResultsTable.wrong,
        totalQuestions: quizResultsTable.totalQuestions,
        accuracy: quizResultsTable.accuracy,
      })
      .from(quizResultsTable)
      .where(gte(quizResultsTable.createdAt, cutoff));

    const userStatsMap = new Map<string, { xp: number; tests: number; totalAccuracy: number }>();
    for (const r of periodResults) {
      const xpGained = Math.max(0, Math.floor(r.score * 10));
      const existing = userStatsMap.get(r.userId);
      if (existing) {
        existing.xp += xpGained;
        existing.tests += 1;
        existing.totalAccuracy += r.accuracy;
      } else {
        userStatsMap.set(r.userId, { xp: xpGained, tests: 1, totalAccuracy: r.accuracy });
      }
    }

    if (userStatsMap.size === 0) {
      res.json([]);
      return;
    }

    const userIds = Array.from(userStatsMap.keys());
    const userInfoRows = await db
      .select({
        userId: leaderboardTable.userId,
        displayName: leaderboardTable.displayName,
        photoURL: leaderboardTable.photoURL,
        isPremium: leaderboardTable.isPremium,
        streak: leaderboardTable.streak,
        examCategory: leaderboardTable.examCategory,
      })
      .from(leaderboardTable)
      .where(inArray(leaderboardTable.userId, userIds));

    const userInfoMap = new Map(userInfoRows.map((r) => [r.userId, r]));
    const achievementsMap = await getAchievementsMap(userIds);

    const aggregated = Array.from(userStatsMap.entries())
      .map(([userId, stats]) => {
        const info = userInfoMap.get(userId);
        return {
          userId,
          displayName: info?.displayName ?? userId,
          photoURL: info?.photoURL ?? null,
          xp: stats.xp,
          testsAttempted: stats.tests,
          accuracy: stats.tests > 0 ? stats.totalAccuracy / stats.tests : 0,
          streak: info?.streak ?? 0,
          isPremium: info?.isPremium ?? false,
          examCategory: info?.examCategory ?? null,
        };
      })
      .sort((a, b) => b.xp - a.xp)
      .slice(0, safeLimit);

    entries = aggregated.map((r, i) => ({
      rank: i + 1,
      ...r,
      rankChange: null,
      achievements: achievementsMap.get(r.userId) ?? [],
    }));
  }

  if (process.env["NODE_ENV"] === "development") {
    req.log.debug({ query: "get_leaderboard", period: period ?? "all", examCategory: examCategory ?? null, ms: Date.now() - queryStart, rows: entries.length }, "DB query");
  }

  res.json(GetLeaderboardResponse.parse(entries));
});

async function getAchievementsMap(userIds: string[]): Promise<Map<string, string[]>> {
  if (userIds.length === 0) return new Map();

  const earned = await db
    .select({
      userId: userAchievementsTable.userId,
      achievementId: userAchievementsTable.achievementId,
    })
    .from(userAchievementsTable)
    .where(inArray(userAchievementsTable.userId, userIds));

  const map = new Map<string, string[]>();
  for (const row of earned) {
    const arr = map.get(row.userId) ?? [];
    arr.push(row.achievementId);
    map.set(row.userId, arr);
  }
  return map;
}

export default router;
