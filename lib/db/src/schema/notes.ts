import { pgTable, text, boolean, integer, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const notesTable = pgTable("notes", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").notNull(),
  subject: text("subject"),
  isPremium: boolean("is_premium").notNull().default(false),
  fileType: text("file_type").notNull().default("pdf"),
  fileURL: text("file_url"),
  thumbnailURL: text("thumbnail_url"),
  downloadCount: integer("download_count").notNull().default(0),
  fileSizeKb: integer("file_size_kb"),
  pageCount: integer("page_count"),
  previewURL: text("preview_url"),
  price: integer("price").notNull().default(0),
  originalPrice: integer("original_price"),
  salePrice: integer("sale_price"),
  isDraft: boolean("is_draft").notNull().default(false),
  isFeatured: boolean("is_featured").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("notes_category_idx").on(t.category),
]);

export const insertNoteSchema = createInsertSchema(notesTable).omit({ createdAt: true });
export type InsertNote = z.infer<typeof insertNoteSchema>;
export type Note = typeof notesTable.$inferSelect;
