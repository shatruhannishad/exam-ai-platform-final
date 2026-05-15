import { Router, type IRouter } from "express";
import { db, bannersTable } from "@workspace/db";
import { eq, and, or, lte, gte, isNull, asc } from "drizzle-orm";
import { randomUUID } from "crypto";
import {
  ListBannersResponse,
  CreateBannerBody,
  UpdateBannerBody,
  UpdateBannerResponse,
  GetActiveBannersResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapBanner(b: typeof bannersTable.$inferSelect) {
  return {
    id: b.id,
    title: b.title,
    message: b.message,
    imageUrl: b.imageUrl ?? null,
    colour: b.colour,
    ctaUrl: b.ctaUrl ?? null,
    ctaLabel: b.ctaLabel ?? null,
    startsAt: b.startsAt ? b.startsAt.toISOString() : null,
    endsAt: b.endsAt ? b.endsAt.toISOString() : null,
    isActive: b.isActive,
    sortOrder: b.sortOrder,
    createdAt: b.createdAt.toISOString(),
  };
}

router.get("/banners/active", async (_req, res): Promise<void> => {
  const now = new Date();

  const banners = await db
    .select()
    .from(bannersTable)
    .where(
      and(
        eq(bannersTable.isActive, true),
        or(isNull(bannersTable.startsAt), lte(bannersTable.startsAt, now)),
        or(isNull(bannersTable.endsAt), gte(bannersTable.endsAt, now)),
      ),
    )
    .orderBy(asc(bannersTable.sortOrder));

  res.json(GetActiveBannersResponse.parse(banners.map(mapBanner)));
});

router.get("/admin/banners", async (_req, res): Promise<void> => {
  const banners = await db
    .select()
    .from(bannersTable)
    .orderBy(asc(bannersTable.sortOrder));

  res.json(ListBannersResponse.parse(banners.map(mapBanner)));
});

router.post("/admin/banners", async (req, res): Promise<void> => {
  const parsed = CreateBannerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const d = parsed.data;
  const [banner] = await db
    .insert(bannersTable)
    .values({
      id: randomUUID(),
      title: d.title,
      message: d.message,
      imageUrl: d.imageUrl ?? null,
      colour: d.colour ?? "blue",
      ctaUrl: d.ctaUrl ?? null,
      ctaLabel: d.ctaLabel ?? null,
      startsAt: d.startsAt ? new Date(d.startsAt) : null,
      endsAt: d.endsAt ? new Date(d.endsAt) : null,
      isActive: d.isActive ?? true,
      sortOrder: d.sortOrder ?? 0,
    })
    .returning();

  res.status(201).json(UpdateBannerResponse.parse(mapBanner(banner)));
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
  if ("imageUrl" in d) updateData.imageUrl = d.imageUrl ?? null;
  if (d.colour !== undefined) updateData.colour = d.colour;
  if ("ctaUrl" in d) updateData.ctaUrl = d.ctaUrl ?? null;
  if ("ctaLabel" in d) updateData.ctaLabel = d.ctaLabel ?? null;
  if ("startsAt" in d) updateData.startsAt = d.startsAt ? new Date(d.startsAt) : null;
  if ("endsAt" in d) updateData.endsAt = d.endsAt ? new Date(d.endsAt) : null;
  if (d.isActive !== undefined) updateData.isActive = d.isActive;
  if (d.sortOrder !== undefined) updateData.sortOrder = d.sortOrder;

  const [updated] = await db
    .update(bannersTable)
    .set(updateData)
    .where(eq(bannersTable.id, id))
    .returning();

  res.json(UpdateBannerResponse.parse(mapBanner(updated)));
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
