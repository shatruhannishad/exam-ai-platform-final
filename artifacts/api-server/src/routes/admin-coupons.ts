import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, couponsTable } from "@workspace/db";
import { randomUUID } from "crypto";
import { requireAdmin, requireSuperAdmin } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/admin/coupons", requireAdmin, async (_req, res): Promise<void> => {
  const coupons = await db
    .select()
    .from(couponsTable)
    .orderBy(desc(couponsTable.createdAt));

  res.json(
    coupons.map((c) => ({
      id: c.id,
      code: c.code,
      discountPercent: c.discountPercent,
      maxUses: c.maxUses,
      usedCount: c.usedCount,
      expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
      isActive: c.isActive,
      createdAt: c.createdAt.toISOString(),
    })),
  );
});

router.post("/admin/coupons", requireSuperAdmin, async (req, res): Promise<void> => {
  const { code, discountPercent, maxUses, expiresAt } = req.body as {
    code?: string;
    discountPercent?: number;
    maxUses?: number;
    expiresAt?: string | null;
  };

  if (!code || discountPercent === undefined) {
    res.status(400).json({ error: "code and discountPercent are required" });
    return;
  }

  if (discountPercent < 1 || discountPercent > 100) {
    res.status(400).json({ error: "discountPercent must be between 1 and 100" });
    return;
  }

  const [created] = await db
    .insert(couponsTable)
    .values({
      id: randomUUID(),
      code: code.toUpperCase().trim(),
      discountPercent,
      maxUses: maxUses ?? 100,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isActive: true,
    })
    .returning();

  res.status(201).json({
    id: created.id,
    code: created.code,
    discountPercent: created.discountPercent,
    maxUses: created.maxUses,
    usedCount: created.usedCount,
    expiresAt: created.expiresAt ? created.expiresAt.toISOString() : null,
    isActive: created.isActive,
    createdAt: created.createdAt.toISOString(),
  });
});

router.patch("/admin/coupons/:id", requireSuperAdmin, async (req, res): Promise<void> => {
  const id = req.params["id"] as string;
  const { isActive, maxUses, expiresAt } = req.body as {
    isActive?: boolean;
    maxUses?: number;
    expiresAt?: string | null;
  };

  const update: Partial<typeof couponsTable.$inferInsert> = {};
  if (isActive !== undefined) update.isActive = isActive;
  if (maxUses !== undefined) update.maxUses = maxUses;
  if (expiresAt !== undefined) update.expiresAt = expiresAt ? new Date(expiresAt) : null;

  if (Object.keys(update).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [updated] = await db
    .update(couponsTable)
    .set(update)
    .where(eq(couponsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Coupon not found" });
    return;
  }

  res.json({
    id: updated.id,
    code: updated.code,
    discountPercent: updated.discountPercent,
    maxUses: updated.maxUses,
    usedCount: updated.usedCount,
    expiresAt: updated.expiresAt ? updated.expiresAt.toISOString() : null,
    isActive: updated.isActive,
    createdAt: updated.createdAt.toISOString(),
  });
});

export default router;
