import { pgTable, text, integer, real, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const quizResultsTable = pgTable("quiz_results", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  mockTestId: text("mock_test_id").notNull(),
  mockTestTitle: text("mock_test_title").notNull().default(""),
  score: real("score").notNull(),
  totalQuestions: integer("total_questions").notNull(),
  correct: integer("correct").notNull(),
  wrong: integer("wrong").notNull(),
  skipped: integer("skipped").notNull(),
  accuracy: real("accuracy").notNull(),
  timeTaken: integer("time_taken").notNull(),
  rank: integer("rank"),
  subjectWise: jsonb("subject_wise").notNull().default([]),
  weakTopics: text("weak_topics").array().notNull().default([]),
  answers: jsonb("answers").notNull().default([]),
  timeSpentPerQuestion: jsonb("time_spent_per_question").default({}),
  timeSpentPerSubject: jsonb("time_spent_per_subject").notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertQuizResultSchema = createInsertSchema(quizResultsTable).omit({ createdAt: true });
export type InsertQuizResult = z.infer<typeof insertQuizResultSchema>;
export type QuizResult = typeof quizResultsTable.$inferSelect;
