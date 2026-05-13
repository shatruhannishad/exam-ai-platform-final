import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const pdfPurchasesTable = pgTable("pdf_purchases", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  noteId: text("note_id").notNull(),
  amount: integer("amount").notNull().default(0),
  razorpayOrderId: text("razorpay_order_id"),
  razorpayPaymentId: text("razorpay_payment_id"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPdfPurchaseSchema = createInsertSchema(pdfPurchasesTable).omit({ createdAt: true });
export type InsertPdfPurchase = z.infer<typeof insertPdfPurchaseSchema>;
export type PdfPurchase = typeof pdfPurchasesTable.$inferSelect;
