import { db, dailyGoalsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { randomUUID } from "crypto";

const DEFAULT_GOALS: Record<string, { label: string; target: number }> = {
  mock_test: { label: "Complete 1 mock test", target: 1 },
  reading: { label: "Read 1 PDF/notes", target: 1 },
  practice_questions: { label: "Answer 20 practice questions", target: 20 },
};

/**
 * Increment a user's daily goal progress for a given goalType.
 * If the goal row does not exist yet, it is created (upserted) before
 * incrementing so progress is never silently dropped.
 */
export async function incrementGoalProgress(
  userId: string,
  goalType: string,
  increment = 1,
  date = new Date().toISOString().slice(0, 10)
): Promise<void> {
  const defaults = DEFAULT_GOALS[goalType];
  if (!defaults) return;

  // Upsert: create if missing, then increment
  await db
    .insert(dailyGoalsTable)
    .values({
      id: randomUUID(),
      userId,
      date,
      goalType,
      label: defaults.label,
      target: defaults.target,
      progress: 0,
      completed: false,
    })
    .onConflictDoNothing();

  // Re-fetch and update in one step, capped at target
  const [existing] = await db
    .select()
    .from(dailyGoalsTable)
    .where(
      and(
        eq(dailyGoalsTable.userId, userId),
        eq(dailyGoalsTable.date, date),
        eq(dailyGoalsTable.goalType, goalType)
      )
    );

  if (!existing || existing.completed) return;

  const newProgress = Math.min(existing.target, existing.progress + increment);
  await db
    .update(dailyGoalsTable)
    .set({
      progress: newProgress,
      completed: newProgress >= existing.target,
      updatedAt: new Date(),
    })
    .where(eq(dailyGoalsTable.id, existing.id));
}
