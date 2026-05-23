import {
  pgTable,
  text,
  integer,
  boolean,
  real,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const mockTestsTable = pgTable(
  "mock_tests",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    category: text("category").notNull(),
    subject: text("subject"),
    duration: integer("duration").notNull(),
    totalQuestions: integer("total_questions").notNull(),
    isPremium: boolean("is_premium").notNull().default(false),
    difficulty: text("difficulty").notNull().default("medium"),
    attemptCount: integer("attempt_count").notNull().default(0),
    averageScore: real("average_score"),
    negativeMarking: real("negative_marking").notNull().default(0.25),
    questionIds: text("question_ids").array().notNull().default([]),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    isDraft: boolean("is_draft").notNull().default(false),
    isFeatured: boolean("is_featured").notNull().default(false),
    instructions: text("instructions"),
    thumbnailUrl: text("thumbnail_url"),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("mock_tests_category_idx").on(t.category)],
);

export const insertMockTestSchema = createInsertSchema(mockTestsTable).omit({
  createdAt: true,
});
export type InsertMockTest = z.infer<typeof insertMockTestSchema>;
export type MockTest = typeof mockTestsTable.$inferSelect;
