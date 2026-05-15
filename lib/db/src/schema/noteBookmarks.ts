import { pgTable, text, integer, timestamp, unique } from "drizzle-orm/pg-core";

export const noteBookmarksTable = pgTable("note_bookmarks", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  noteId: text("note_id").notNull(),
  page: integer("page").notNull(),
  label: text("label"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  unique("note_bookmarks_user_note_page").on(t.userId, t.noteId, t.page),
]);

export type NoteBookmark = typeof noteBookmarksTable.$inferSelect;
export type InsertNoteBookmark = typeof noteBookmarksTable.$inferInsert;
