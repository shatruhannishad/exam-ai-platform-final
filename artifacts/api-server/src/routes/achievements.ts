import { Router, type IRouter } from "express";
import { eq, and, desc, count, sql } from "drizzle-orm";
import { db, userAchievementsTable, leaderboardTable, quizResultsTable, mockTestsTable } from "@workspace/db";
import { CheckAchievementsBody, CheckAchievementsResponse, GetUserAchievementsParams } from "@workspace/api-zod";
import { ACHIEVEMENTS, ACHIEVEMENT_MAP } from "../lib/achievements";
import { randomUUID } from "crypto";

const router: IRouter = Router();

router.get("/users/achievements/:userId", async (req, res): Promise<void> => {
  const params = GetUserAchievementsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const earned = await db
    .select()
    .from(userAchievementsTable)
    .where(eq(userAchievementsTable.userId, params.data.userId))
    .orderBy(desc(userAchievementsTable.earnedAt));

  res.json(earned.map((a) => ({
    id: a.id,
    userId: a.userId,
    achievementId: a.achievementId,
    earnedAt: a.earnedAt.toISOString(),
  })));
});

router.post("/users/achievements/check", async (req, res): Promise<void> => {
  const parsed = CheckAchievementsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { userId, resultId } = parsed.data;
  const newAchievements = await checkAndGrantAchievements(userId, resultId);

  res.json(CheckAchievementsResponse.parse({ newAchievements }));
});

export async function checkAndGrantAchievements(userId: string, resultId: string): Promise<typeof ACHIEVEMENTS[0][]> {
  const [result] = await db
    .select()
    .from(quizResultsTable)
    .where(eq(quizResultsTable.id, resultId));

  if (!result) return [];

  const [leaderboardEntry] = await db
    .select()
    .from(leaderboardTable)
    .where(eq(leaderboardTable.userId, userId));

  const [testCount] = await db
    .select({ count: count() })
    .from(quizResultsTable)
    .where(eq(quizResultsTable.userId, userId));

  const [allUsersRanked] = await db
    .select({ count: count() })
    .from(leaderboardTable);

  const userRank = leaderboardEntry ? await getUserRank(userId) : null;

  const [testForDuration] = await db
    .select()
    .from(mockTestsTable)
    .where(eq(mockTestsTable.id, result.mockTestId));

  const alreadyEarned = await db
    .select({ achievementId: userAchievementsTable.achievementId })
    .from(userAchievementsTable)
    .where(eq(userAchievementsTable.userId, userId));
  const earnedSet = new Set(alreadyEarned.map((a) => a.achievementId));

  const toGrant: string[] = [];
  const totalTests = testCount?.count ?? 0;
  const streak = leaderboardEntry?.streak ?? 0;
  const accuracy = result.accuracy ?? 0;
  const timeTaken = result.timeTaken ?? 0;
  const durationSeconds = testForDuration ? testForDuration.duration * 60 : Infinity;

  if (!earnedSet.has("first-test") && totalTests >= 1) toGrant.push("first-test");
  if (!earnedSet.has("streak-3") && streak >= 3) toGrant.push("streak-3");
  if (!earnedSet.has("streak-7") && streak >= 7) toGrant.push("streak-7");
  if (!earnedSet.has("streak-10") && streak >= 10) toGrant.push("streak-10");
  if (!earnedSet.has("top-100") && userRank !== null && userRank <= 100) toGrant.push("top-100");
  if (!earnedSet.has("top-10") && userRank !== null && userRank <= 10) toGrant.push("top-10");
  if (!earnedSet.has("perfect-score") && accuracy >= 100) toGrant.push("perfect-score");
  if (!earnedSet.has("speed-runner") && durationSeconds !== Infinity && timeTaken <= durationSeconds * 0.5) toGrant.push("speed-runner");
  if (!earnedSet.has("test-veteran") && totalTests >= 10) toGrant.push("test-veteran");
  if (!earnedSet.has("test-champion") && totalTests >= 50) toGrant.push("test-champion");

  if (toGrant.length > 0) {
    await db.insert(userAchievementsTable).values(
      toGrant.map((id) => ({
        id: randomUUID(),
        userId,
        achievementId: id,
      }))
    );
  }

  return toGrant.map((id) => ACHIEVEMENT_MAP.get(id)!).filter(Boolean);
}

async function getUserRank(userId: string): Promise<number | null> {
  const ranked = await db
    .select({ userId: leaderboardTable.userId })
    .from(leaderboardTable)
    .orderBy(desc(leaderboardTable.xp));

  const idx = ranked.findIndex((r) => r.userId === userId);
  return idx >= 0 ? idx + 1 : null;
}

export default router;
