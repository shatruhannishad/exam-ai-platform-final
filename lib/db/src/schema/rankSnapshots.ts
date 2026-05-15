import { pgTable, text, integer, date, index, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const rankSnapshotsTable = pgTable("rank_snapshots", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  rank: integer("rank").notNull(),
  xp: integer("xp").notNull(),
  snapshotDate: date("snapshot_date").notNull(),
}, (t) => [
  index("rank_snapshots_user_date_idx").on(t.userId, t.snapshotDate),
  unique("rank_snapshots_user_date_uniq").on(t.userId, t.snapshotDate),
]);

export const insertRankSnapshotSchema = createInsertSchema(rankSnapshotsTable);
export type InsertRankSnapshot = z.infer<typeof insertRankSnapshotSchema>;
export type RankSnapshot = typeof rankSnapshotsTable.$inferSelect;
