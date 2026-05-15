import { Router, type IRouter } from "express";
import { z } from "zod/v4";
import { db, dailyGoalsTable, usersTable } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

const DEFAULT_GOALS = [
  { goalType: "mock_test", label: "Complete 1 mock test", target: 1 },
  { goalType: "reading", label: "Read 1 PDF/notes", target: 1 },
  { goalType: "practice_questions", label: "Answer 20 practice questions", target: 20 },
];

async function isSelfOrAdmin(callerId: string, targetUserId: string): Promise<boolean> {
  if (callerId === targetUserId) return true;
  const [user] = await db
    .select({ role: usersTable.role })
    .from(usersTable)
    .where(eq(usersTable.id, callerId));
  return user?.role === "admin";
}

async function computeStreak(userId: string): Promise<number> {
  const rows = await db
    .select({
      date: dailyGoalsTable.date,
      completedCount: sql<number>`count(*) filter (where ${dailyGoalsTable.completed} = true)`,
      totalCount: sql<number>`count(*)`,
    })
    .from(dailyGoalsTable)
    .where(eq(dailyGoalsTable.userId, userId))
    .groupBy(dailyGoalsTable.date)
    .orderBy(desc(dailyGoalsTable.date))
    .limit(60);

  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < rows.length; i++) {
    const expected = new Date(today);
    expected.setDate(today.getDate() - i);
    const expectedStr = expected.toISOString().slice(0, 10);

    const row = rows.find((r) => r.date === expectedStr);
    if (!row) break;

    const all = Number(row.totalCount);
    const done = Number(row.completedCount);
    if (all > 0 && done === all) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

router.get("/goals/:userId", requireAuth, async (req, res): Promise<void> => {
  const userId = req.params["userId"] as string;
  const callerId = res.locals["userId"] as string;

  if (!(await isSelfOrAdmin(callerId, userId))) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const date = (req.query.date as string) || new Date().toISOString().slice(0, 10);

  let goals = await db
    .select()
    .from(dailyGoalsTable)
    .where(and(eq(dailyGoalsTable.userId, userId), eq(dailyGoalsTable.date, date)));

  if (goals.length === 0) {
    const inserts = DEFAULT_GOALS.map((g) => ({
      id: randomUUID(),
      userId,
      date,
      goalType: g.goalType,
      label: g.label,
      target: g.target,
      progress: 0,
      completed: false,
    }));

    await db.insert(dailyGoalsTable).values(inserts).onConflictDoNothing();

    goals = await db
      .select()
      .from(dailyGoalsTable)
      .where(and(eq(dailyGoalsTable.userId, userId), eq(dailyGoalsTable.date, date)));
  }

  const streak = await computeStreak(userId);

  res.json({
    goals: goals.map((g) => ({
      ...g,
      createdAt: g.createdAt.toISOString(),
      updatedAt: g.updatedAt.toISOString(),
    })),
    streak,
    date,
  });
});

router.patch("/goals/:userId/progress", requireAuth, async (req, res): Promise<void> => {
  const userId = req.params["userId"] as string;
  const callerId = res.locals["userId"] as string;

  if (!(await isSelfOrAdmin(callerId, userId))) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const body = z
    .object({
      date: z.string().optional(),
      goalType: z.string(),
      increment: z.number().int().min(1).default(1),
    })
    .safeParse(req.body);

  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const date = body.data.date || new Date().toISOString().slice(0, 10);

  const [existing] = await db
    .select()
    .from(dailyGoalsTable)
    .where(
      and(
        eq(dailyGoalsTable.userId, userId),
        eq(dailyGoalsTable.date, date),
        eq(dailyGoalsTable.goalType, body.data.goalType)
      )
    );

  if (!existing) {
    const defaultGoal = DEFAULT_GOALS.find((g) => g.goalType === body.data.goalType);
    if (!defaultGoal) {
      res.status(404).json({ error: "Goal type not found" });
      return;
    }

    const newProgress = body.data.increment;
    const newGoal = {
      id: randomUUID(),
      userId,
      date,
      goalType: defaultGoal.goalType,
      label: defaultGoal.label,
      target: defaultGoal.target,
      progress: newProgress,
      completed: newProgress >= defaultGoal.target,
    };

    await db.insert(dailyGoalsTable).values(newGoal).onConflictDoNothing();
    const [created] = await db
      .select()
      .from(dailyGoalsTable)
      .where(and(eq(dailyGoalsTable.userId, userId), eq(dailyGoalsTable.date, date), eq(dailyGoalsTable.goalType, body.data.goalType)));

    res.json({ ...created, createdAt: created.createdAt.toISOString(), updatedAt: created.updatedAt.toISOString() });
    return;
  }

  const newProgress = Math.min(existing.target, existing.progress + body.data.increment);
  const completed = newProgress >= existing.target;

  await db
    .update(dailyGoalsTable)
    .set({ progress: newProgress, completed, updatedAt: new Date() })
    .where(eq(dailyGoalsTable.id, existing.id));

  const [updated] = await db
    .select()
    .from(dailyGoalsTable)
    .where(eq(dailyGoalsTable.id, existing.id));

  res.json({ ...updated, createdAt: updated.createdAt.toISOString(), updatedAt: updated.updatedAt.toISOString() });
});

export default router;
