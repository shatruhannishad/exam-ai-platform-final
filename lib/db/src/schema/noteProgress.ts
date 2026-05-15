import { pgTable, text, integer, timestamp, unique } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const noteProgressTable = pgTable("note_progress", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  noteId: text("note_id").notNull(),
  lastPage: integer("last_page").notNull().default(1),
  totalPages: integer("total_pages").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  unique("note_progress_user_note").on(t.userId, t.noteId),
]);

export type NoteProgress = typeof noteProgressTable.$inferSelect;
export type InsertNoteProgress = typeof noteProgressTable.$inferInsert;
