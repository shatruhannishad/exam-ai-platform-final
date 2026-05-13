import { Router, type IRouter } from "express";
import { eq, ilike, and } from "drizzle-orm";
import { db, notesTable } from "@workspace/db";
import { GetNotesQueryParams, GetNotesResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/notes", async (req, res): Promise<void> => {
  const parsed = GetNotesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { category, isPremium, search } = parsed.data;
  const conditions = [];
  if (category) conditions.push(eq(notesTable.category, category));
  if (isPremium !== null && isPremium !== undefined) conditions.push(eq(notesTable.isPremium, isPremium));
  if (search) conditions.push(ilike(notesTable.title, `%${search}%`));

  const notes = await db
    .select()
    .from(notesTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(notesTable.createdAt);

  res.json(GetNotesResponse.parse(notes.map(n => ({ ...n, createdAt: n.createdAt.toISOString() }))));
});

export default router;
