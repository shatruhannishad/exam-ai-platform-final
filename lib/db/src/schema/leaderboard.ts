import { pgTable, text, integer, real, boolean, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const leaderboardTable = pgTable("leaderboard", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  displayName: text("display_name").notNull(),
  photoURL: text("photo_url"),
  xp: integer("xp").notNull().default(0),
  testsAttempted: integer("tests_attempted").notNull().default(0),
  accuracy: real("accuracy").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  isPremium: boolean("is_premium").notNull().default(false),
  examCategory: text("exam_category"),
  previousRank: integer("previous_rank"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (t) => [
  index("leaderboard_xp_idx").on(t.xp),
]);

export const insertLeaderboardSchema = createInsertSchema(leaderboardTable);
export type InsertLeaderboard = z.infer<typeof insertLeaderboardSchema>;
export type Leaderboard = typeof leaderboardTable.$inferSelect;
