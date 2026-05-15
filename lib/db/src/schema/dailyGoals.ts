import { pgTable, text, integer, boolean, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const dailyGoalsTable = pgTable(
  "daily_goals",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    date: text("date").notNull(),
    goalType: text("goal_type").notNull(),
    label: text("label").notNull(),
    target: integer("target").notNull(),
    progress: integer("progress").notNull().default(0),
    completed: boolean("completed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("daily_goals_user_date_type").on(t.userId, t.date, t.goalType)]
);

export const insertDailyGoalSchema = createInsertSchema(dailyGoalsTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertDailyGoal = z.infer<typeof insertDailyGoalSchema>;
export type DailyGoal = typeof dailyGoalsTable.$inferSelect;
