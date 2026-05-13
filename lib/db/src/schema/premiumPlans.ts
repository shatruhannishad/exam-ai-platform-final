import { pgTable, text, real, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const premiumPlansTable = pgTable("premium_plans", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  price: real("price").notNull(),
  originalPrice: real("original_price"),
  duration: integer("duration").notNull(),
  features: text("features").array().notNull().default([]),
  isActive: boolean("is_active").notNull().default(true),
  isPopular: boolean("is_popular").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPremiumPlanSchema = createInsertSchema(premiumPlansTable).omit({ createdAt: true });
export type InsertPremiumPlan = z.infer<typeof insertPremiumPlanSchema>;
export type PremiumPlan = typeof premiumPlansTable.$inferSelect;
