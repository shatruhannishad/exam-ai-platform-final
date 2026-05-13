import { pgTable, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const examCategoriesTable = pgTable("exam_categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  questionsCount: integer("questions_count").notNull().default(0),
  testsCount: integer("tests_count").notNull().default(0),
  icon: text("icon").notNull(),
  color: text("color").notNull().default("#6366f1"),
  parentSlug: text("parent_slug"),
  isDraft: boolean("is_draft").notNull().default(false),
  isFeatured: boolean("is_featured").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertExamCategorySchema = createInsertSchema(examCategoriesTable).omit({ createdAt: true });
export type InsertExamCategory = z.infer<typeof insertExamCategorySchema>;
export type ExamCategory = typeof examCategoriesTable.$inferSelect;
