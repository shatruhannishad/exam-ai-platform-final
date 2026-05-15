import { Router, type IRouter } from "express";
import { db, bannersTable } from "@workspace/db";
import { eq, and, or, lte, gte, isNull } from "drizzle-orm";
import { randomUUID } from "crypto";
import {
  ListBannersResponse,
  CreateBannerBody,
  UpdateBannerBody,
  UpdateBannerResponse,
  GetActiveBannersResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/banners/active", async (_req, res): Promise<void> => {
  const now = new Date();

  const banners = await db.select().from(bannersTable).where(
    and(
      eq(bannersTable.isActive, true),
      or(
        isNull(bannersTable.startsAt),
        lte(bannersTable.startsAt, now),
      ),
      or(
        isNull(bannersTable.endsAt),
        gte(bannersTable.endsAt, now),
      ),
    )
  );

  res.json(GetActiveBannersResponse.parse(banners.map(b => ({
    id: b.id,
    title: b.title,
    message: b.message,
    colour: b.colour,
    ctaUrl: b.ctaUrl ?? null,
    ctaLabel: b.ctaLabel ?? null,
    startsAt: b.startsAt ? b.startsAt.toISOString() : null,
    endsAt: b.endsAt ? b.endsAt.toISOString() : null,
    isActive: b.isActive,
    createdAt: b.createdAt.toISOString(),
  }))));
});

router.get("/admin/banners", async (_req, res): Promise<void> => {
  const banners = await db.select().from(bannersTable);
  res.json(ListBannersResponse.parse(banners.map(b => ({
    id: b.id,
    title: b.title,
    message: b.message,
    colour: b.colour,
    ctaUrl: b.ctaUrl ?? null,
    ctaLabel: b.ctaLabel ?? null,
    startsAt: b.startsAt ? b.startsAt.toISOString() : null,
    endsAt: b.endsAt ? b.endsAt.toISOString() : null,
    isActive: b.isActive,
    createdAt: b.createdAt.toISOString(),
  }))));
});

router.post("/admin/banners", async (req, res): Promise<void> => {
  const parsed = CreateBannerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const d = parsed.data;
  const [banner] = await db.insert(bannersTable).values({
    id: randomUUID(),
    title: d.title,
    message: d.message,
    colour: d.colour ?? "blue",
    ctaUrl: d.ctaUrl ?? null,
    ctaLabel: d.ctaLabel ?? null,
    startsAt: d.startsAt ? new Date(d.startsAt) : null,
    endsAt: d.endsAt ? new Date(d.endsAt) : null,
    isActive: d.isActive ?? true,
  }).returning();

  res.status(201).json(UpdateBannerResponse.parse({
    id: banner.id,
    title: banner.title,
    message: banner.message,
    colour: banner.colour,
    ctaUrl: banner.ctaUrl ?? null,
    ctaLabel: banner.ctaLabel ?? null,
    startsAt: banner.startsAt ? banner.startsAt.toISOString() : null,
    endsAt: banner.endsAt ? banner.endsAt.toISOString() : null,
    isActive: banner.isActive,
    createdAt: banner.createdAt.toISOString(),
  }));
});

router.patch("/admin/banners/:id", async (req, res): Promise<void> => {
  const { id } = req.params;
  const parsed = UpdateBannerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const [existing] = await db.select().from(bannersTable).where(eq(bannersTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Banner not found" });
    return;
  }

  const d = parsed.data;
  const updateData: Partial<typeof bannersTable.$inferInsert> = {};
  if (d.title !== undefined) updateData.title = d.title;
  if (d.message !== undefined) updateData.message = d.message;
  if (d.colour !== undefined) updateData.colour = d.colour;
  if ("ctaUrl" in d) updateData.ctaUrl = d.ctaUrl ?? null;
  if ("ctaLabel" in d) updateData.ctaLabel = d.ctaLabel ?? null;
  if ("startsAt" in d) updateData.startsAt = d.startsAt ? new Date(d.startsAt) : null;
  if ("endsAt" in d) updateData.endsAt = d.endsAt ? new Date(d.endsAt) : null;
  if (d.isActive !== undefined) updateData.isActive = d.isActive;

  const [updated] = await db.update(bannersTable).set(updateData).where(eq(bannersTable.id, id)).returning();

  res.json(UpdateBannerResponse.parse({
    id: updated.id,
    title: updated.title,
    message: updated.message,
    colour: updated.colour,
    ctaUrl: updated.ctaUrl ?? null,
    ctaLabel: updated.ctaLabel ?? null,
    startsAt: updated.startsAt ? updated.startsAt.toISOString() : null,
    endsAt: updated.endsAt ? updated.endsAt.toISOString() : null,
    isActive: updated.isActive,
    createdAt: updated.createdAt.toISOString(),
  }));
});

router.delete("/admin/banners/:id", async (req, res): Promise<void> => {
  const { id } = req.params;
  const [existing] = await db.select().from(bannersTable).where(eq(bannersTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Banner not found" });
    return;
  }
  await db.delete(bannersTable).where(eq(bannersTable.id, id));
  res.status(204).send();
});

export default router;
