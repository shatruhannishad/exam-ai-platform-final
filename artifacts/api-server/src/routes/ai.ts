import { Router, type IRouter } from "express";
import { z } from "zod/v4";
import { db, quizResultsTable, leaderboardTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  solveDoubt,
  generateStudyPlan,
  analyzeWeakAreas,
  predictRank,
} from "../services/ai";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

async function isSelfOrAdmin(callerId: string, targetUserId: string): Promise<boolean> {
  if (callerId === targetUserId) return true;
  const [user] = await db
    .select({ role: usersTable.role })
    .from(usersTable)
    .where(eq(usersTable.id, callerId));
  return user?.role === "admin";
}

router.post("/ai/doubt", requireAuth, async (req, res): Promise<void> => {
  const body = z
    .object({
      userId: z.string(),
      question: z.string().min(5),
      subject: z.string().optional(),
      context: z.string().optional(),
    })
    .safeParse(req.body);

  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const callerId = res.locals["userId"] as string;
  if (!(await isSelfOrAdmin(callerId, body.data.userId))) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const result = await solveDoubt(body.data);
  res.json(result);
});

router.post("/ai/study-plan", requireAuth, async (req, res): Promise<void> => {
  const body = z
    .object({
      userId: z.string(),
      targetExam: z.string(),
      examDate: z.string().optional(),
      weakAreas: z.array(z.string()).default([]),
      dailyHoursAvailable: z.number().min(0.5).max(12).default(2),
    })
    .safeParse(req.body);

  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const callerId = res.locals["userId"] as string;
  if (!(await isSelfOrAdmin(callerId, body.data.userId))) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const result = await generateStudyPlan(body.data);
  res.json(result);
});

router.get("/ai/weak-areas/:userId", requireAuth, async (req, res): Promise<void> => {
  const userId = req.params["userId"] as string;
  const callerId = res.locals["userId"] as string;

  if (!(await isSelfOrAdmin(callerId, userId))) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const recentResults = await db
    .select()
    .from(quizResultsTable)
    .where(eq(quizResultsTable.userId, userId))
    .orderBy(desc(quizResultsTable.createdAt))
    .limit(10);

  const subjectMap: Record<string, { totalAccuracy: number; count: number }> = {};
  for (const r of recentResults) {
    const sw = r.subjectWise as Array<{
      subject: string;
      accuracy: number;
      total: number;
    }>;
    for (const s of sw) {
      if (!subjectMap[s.subject]) subjectMap[s.subject] = { totalAccuracy: 0, count: 0 };
      subjectMap[s.subject].totalAccuracy += s.accuracy;
      subjectMap[s.subject].count += 1;
    }
  }

  const subjects = Object.entries(subjectMap).map(([subject, data]) => ({
    subject,
    accuracy: data.count > 0 ? data.totalAccuracy / data.count : 50,
    totalQuestions: data.count * 10,
  }));

  const result = await analyzeWeakAreas({ userId, recentResults: subjects });
  res.json(result);
});

router.get("/ai/rank-prediction/:userId", requireAuth, async (req, res): Promise<void> => {
  const userId = req.params["userId"] as string;
  const callerId = res.locals["userId"] as string;

  if (!(await isSelfOrAdmin(callerId, userId))) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [entry] = await db
    .select()
    .from(leaderboardTable)
    .where(eq(leaderboardTable.userId, userId));

  const recentResults = await db
    .select()
    .from(quizResultsTable)
    .where(eq(quizResultsTable.userId, userId))
    .orderBy(desc(quizResultsTable.createdAt))
    .limit(10);

  const subjectMap: Record<string, { totalAccuracy: number; count: number }> = {};
  for (const r of recentResults) {
    const sw = r.subjectWise as Array<{ subject: string; accuracy: number }>;
    for (const s of sw) {
      if (!subjectMap[s.subject]) subjectMap[s.subject] = { totalAccuracy: 0, count: 0 };
      subjectMap[s.subject].totalAccuracy += s.accuracy;
      subjectMap[s.subject].count += 1;
    }
  }

  const weakAreas = Object.entries(subjectMap)
    .map(([subject, data]) => ({
      subject,
      accuracy: data.count > 0 ? data.totalAccuracy / data.count : 50,
    }))
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3)
    .map((s) => s.subject);

  const result = await predictRank({
    userId,
    targetExam: "SSC CGL",
    currentAccuracy: entry?.accuracy ?? 50,
    testsAttempted: entry?.testsAttempted ?? 0,
    xp: entry?.xp ?? 0,
    weakAreas: weakAreas.length > 0 ? weakAreas : ["Quantitative Aptitude", "English"],
  });

  res.json(result);
});

export default router;
