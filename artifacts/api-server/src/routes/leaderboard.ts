import { Router, type IRouter } from "express";
import { desc, eq, sql } from "drizzle-orm";
import { db, leaderboardTable } from "@workspace/db";
import { GetLeaderboardQueryParams, GetLeaderboardResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/leaderboard", async (req, res): Promise<void> => {
  const parsed = GetLeaderboardQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { limit, examCategory } = parsed.data;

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
    })
    .from(leaderboardTable)
    .orderBy(desc(leaderboardTable.xp))
    .limit(limit ?? 10)
    .$dynamic();

  if (examCategory) {
    query = query.where(eq(leaderboardTable.examCategory, examCategory));
  }

  const rows = await query;
  const entries = rows.map((r, i) => ({ rank: i + 1, ...r }));
  res.json(GetLeaderboardResponse.parse(entries));
});

export default router;
