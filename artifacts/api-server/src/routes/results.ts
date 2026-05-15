import { Router, type IRouter } from "express";
import { eq, desc, inArray, sql } from "drizzle-orm";
import { db, quizResultsTable, mockTestsTable, leaderboardTable, questionsTable, rankSnapshotsTable } from "@workspace/db";
import { randomUUID } from "crypto";
import { incrementGoalProgress } from "../services/goalProgress";
import {
  SubmitResultBody,
  ListUserResultsParams,
  ListUserResultsQueryParams,
  ListUserResultsResponse,
} from "@workspace/api-zod";
import { checkAndGrantAchievements } from "./achievements";
import { snapshotUserRank } from "./rankSnapshot";
import { requireAuth } from "../middlewares/requireAuth";
import { checkUserPremium } from "../lib/premiumAccess";

const router: IRouter = Router();

router.post("/exams/results", requireAuth, async (req, res): Promise<void> => {
  const parsed = SubmitResultBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Use the verified identity from the auth middleware — not the body field — to prevent spoofing
  const userId = res.locals["userId"] as string;
  const { mockTestId, answers, timeTaken, timeSpentPerQuestion } = parsed.data;

  const [test] = await db.select().from(mockTestsTable).where(eq(mockTestsTable.id, mockTestId));
  if (!test) {
    res.status(404).json({ error: "Mock test not found" });
    return;
  }

  // Premium tests require an active premium subscription to submit
  if (test.isPremium) {
    const hasPremium = await checkUserPremium(userId);
    if (!hasPremium) {
      res.status(403).json({ error: "Premium subscription required to take this test" });
      return;
    }
  }

  const questionIds = test.questionIds as string[];
  const questions = questionIds.length > 0
    ? await db.select().from(questionsTable).where(inArray(questionsTable.id, questionIds))
    : await db.select().from(questionsTable).where(eq(questionsTable.category, test.category)).limit(test.totalQuestions);

  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  const subjectMap: Record<string, { correct: number; total: number }> = {};
  const subjectTimeMap: Record<string, number> = {};

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const ans = answers[i];
    if (!subjectMap[q.subject]) subjectMap[q.subject] = { correct: 0, total: 0 };
    subjectMap[q.subject].total++;

    if (timeSpentPerQuestion && timeSpentPerQuestion[q.id] !== undefined) {
      subjectTimeMap[q.subject] = (subjectTimeMap[q.subject] || 0) + (timeSpentPerQuestion[q.id] as number);
    }

    if (ans === null || ans === undefined) {
      skipped++;
    } else if (ans === q.correctAnswer) {
      correct++;
      subjectMap[q.subject].correct++;
    } else {
      wrong++;
    }
  }

  const totalAnswered = correct + wrong;
  const accuracy = totalAnswered > 0 ? (correct / totalAnswered) * 100 : 0;
  const score = correct * 2 - wrong * test.negativeMarking;

  const subjectWise = Object.entries(subjectMap).map(([subject, data]) => ({
    subject,
    correct: data.correct,
    total: data.total,
    accuracy: data.total > 0 ? (data.correct / data.total) * 100 : 0,
  }));

  const timeSpentPerSubject = Object.entries(subjectTimeMap).map(([subject, timeSpent]) => ({
    subject,
    timeSpent,
  }));

  const weakTopics = subjectWise
    .filter((s) => s.accuracy < 50)
    .map((s) => s.subject);

  const [result] = await db
    .insert(quizResultsTable)
    .values({
      id: randomUUID(),
      userId,
      mockTestId,
      mockTestTitle: test.title,
      score,
      totalQuestions: questions.length,
      correct,
      wrong,
      skipped,
      accuracy,
      timeTaken,
      subjectWise,
      weakTopics,
      answers,
      timeSpentPerQuestion: timeSpentPerQuestion ?? {},
      timeSpentPerSubject,
    })
    .returning();

  // Snapshot current rank before updating, then update leaderboard
  const xpGained = Math.floor(score * 10);
  const existing = await db.select().from(leaderboardTable).where(eq(leaderboardTable.userId, userId));
  if (existing.length > 0) {
    const currentUserXp = existing[0].xp;
    const [rankRow] = await db
      .select({ rank: sql<number>`count(*)::int + 1` })
      .from(leaderboardTable)
      .where(sql`${leaderboardTable.xp} > ${currentUserXp}`);
    const currentRank = rankRow?.rank ?? null;

    await db
      .update(leaderboardTable)
      .set({
        xp: existing[0].xp + xpGained,
        testsAttempted: existing[0].testsAttempted + 1,
        accuracy: ((existing[0].accuracy * existing[0].testsAttempted) + accuracy) / (existing[0].testsAttempted + 1),
        previousRank: currentRank ?? existing[0].previousRank,
      })
      .where(eq(leaderboardTable.userId, userId));
  }

  // Snapshot rank after leaderboard update (fire-and-forget, errors are non-fatal)
  snapshotUserRank(userId).catch(() => undefined);

  // Auto-increment daily goals (upserts if not yet seeded)
  await incrementGoalProgress(userId, "mock_test");
  await incrementGoalProgress(userId, "practice_questions", questions.length);

  // Check and grant achievements
  const newAchievements = await checkAndGrantAchievements(userId, result.id);

  res.status(201).json({
    ...result,
    subjectWise: result.subjectWise,
    timeSpentPerSubject: result.timeSpentPerSubject as Array<{ subject: string; timeSpent: number }>,
    createdAt: result.createdAt.toISOString(),
    newAchievements,
  });
});

router.get("/exams/results/:userId", requireAuth, async (req, res): Promise<void> => {
  const params = ListUserResultsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  // Ownership check: users can only retrieve their own results
  const requestingUserId = res.locals["userId"] as string;
  if (params.data.userId !== requestingUserId) {
    res.status(403).json({ error: "You can only access your own results" });
    return;
  }

  const query = ListUserResultsQueryParams.safeParse(req.query);
  const limit = query.success ? (query.data.limit ?? 10) : 10;

  const queryStart = process.env["NODE_ENV"] === "development" ? Date.now() : 0;

  const results = await db
    .select()
    .from(quizResultsTable)
    .where(eq(quizResultsTable.userId, params.data.userId))
    .orderBy(desc(quizResultsTable.createdAt))
    .limit(limit);

  if (process.env["NODE_ENV"] === "development") {
    req.log.debug({ query: "list_user_results", userId: params.data.userId, ms: Date.now() - queryStart, rows: results.length }, "DB query");
  }

  res.json(ListUserResultsResponse.parse(
    results.map((r) => ({
      ...r,
      subjectWise: r.subjectWise as Array<{ subject: string; correct: number; total: number; accuracy: number }>,
      timeSpentPerQuestion: (r.timeSpentPerQuestion as Record<string, number> | null) ?? null,
      timeSpentPerSubject: (r.timeSpentPerSubject as Array<{ subject: string; timeSpent: number }>) ?? [],
      createdAt: r.createdAt.toISOString(),
    }))
  ));
});

export default router;
