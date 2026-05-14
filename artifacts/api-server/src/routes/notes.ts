import { Router, type IRouter } from "express";
import { eq, ilike, and } from "drizzle-orm";
import { db, notesTable, usersTable } from "@workspace/db";
import {
  GetNotesQueryParams,
  GetNotesResponse,
  GetNotesResponseItem,
  CreateNoteBody,
  UpdateNoteParams,
  UpdateNoteBody,
  UpdateNoteResponse,
  DeleteNoteParams,
} from "@workspace/api-zod";
import { randomUUID } from "crypto";

const router: IRouter = Router();

function serializeNote(n: typeof notesTable.$inferSelect) {
  return { ...n, createdAt: n.createdAt.toISOString() };
}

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

  // Determine caller's premium status to gate fileURL on premium notes
  const userId = req.headers["x-user-id"] ?? req.headers["authorization"]?.toString().replace(/^Bearer /, "");
  let callerIsPremium = false;
  if (userId && typeof userId === "string") {
    const [user] = await db
      .select({ isPremium: usersTable.isPremium, premiumExpiry: usersTable.premiumExpiry })
      .from(usersTable)
      .where(eq(usersTable.id, userId));
    callerIsPremium = !!(user?.isPremium && user.premiumExpiry && user.premiumExpiry > new Date());
  }

  const serialized = notes.map((n) => {
    const s = serializeNote(n);
    // Strip download URL for premium notes if caller has no active subscription
    if (n.isPremium && !callerIsPremium) {
      return { ...s, fileURL: null };
    }
    return s;
  });

  res.json(GetNotesResponse.parse(serialized));
});

router.post("/notes", async (req, res): Promise<void> => {
  const parsed = CreateNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [note] = await db
    .insert(notesTable)
    .values({ id: randomUUID(), ...parsed.data })
    .returning();
  res.status(201).json(GetNotesResponseItem.parse(serializeNote(note)));
});

router.patch("/notes/:id", async (req, res): Promise<void> => {
  const params = UpdateNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [note] = await db
    .update(notesTable)
    .set(parsed.data)
    .where(eq(notesTable.id, params.data.id))
    .returning();
  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }
  res.json(UpdateNoteResponse.parse(serializeNote(note)));
});

router.delete("/notes/:id", async (req, res): Promise<void> => {
  const params = DeleteNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db.delete(notesTable).where(eq(notesTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Note not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
