import { Router, type IRouter } from "express";
import { eq, ilike, and, sql } from "drizzle-orm";
import { db, notesTable, usersTable, noteProgressTable, noteBookmarksTable } from "@workspace/db";
import { incrementGoalProgress } from "../services/goalProgress";
import { optionalAuth, requireAuth } from "../middlewares/requireAuth";
import {
  GetNotesQueryParams,
  GetNotesResponse,
  GetNotesResponseItem,
  CreateNoteBody,
  UpdateNoteParams,
  UpdateNoteBody,
  UpdateNoteResponse,
  DeleteNoteParams,
  TrackNoteViewParams,
  TrackNoteViewBody,
  TrackNoteViewResponse,
  GetNoteProgressParams,
  GetNoteProgressResponse,
  UpsertNoteProgressBody,
  UpsertNoteProgressResponse,
  GetNoteBookmarksParams,
  GetNoteBookmarksResponse,
  AddNoteBookmarkBody,
  DeleteNoteBookmarkParams,
} from "@workspace/api-zod";
import { randomUUID } from "crypto";

const router: IRouter = Router();

function serializeNote(n: typeof notesTable.$inferSelect) {
  return { ...n, createdAt: n.createdAt.toISOString() };
}

function serializeProgress(p: typeof noteProgressTable.$inferSelect) {
  return { ...p, updatedAt: p.updatedAt.toISOString() };
}

function serializeBookmark(b: typeof noteBookmarksTable.$inferSelect) {
  return { ...b, createdAt: b.createdAt.toISOString() };
}

// ─── Notes list + create ─────────────────────────────────────────────────────

router.get("/notes", optionalAuth, async (req, res): Promise<void> => {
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

  const callerId = res.locals["userId"] as string | undefined;
  let callerIsPremium = false;
  if (callerId) {
    const [user] = await db
      .select({ isPremium: usersTable.isPremium, premiumExpiry: usersTable.premiumExpiry })
      .from(usersTable)
      .where(eq(usersTable.id, callerId));
    callerIsPremium = !!(user?.isPremium && user.premiumExpiry && user.premiumExpiry > new Date());
  }

  const serialized = notes.map((n) => {
    const s = serializeNote(n);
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

// ─── Progress (must come before /notes/:id) ───────────────────────────────────

router.get("/notes/progress/:userId", requireAuth, async (req, res): Promise<void> => {
  const params = GetNoteProgressParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const callerId = res.locals["userId"] as string;
  if (callerId !== params.data.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const progress = await db
    .select()
    .from(noteProgressTable)
    .where(eq(noteProgressTable.userId, params.data.userId))
    .orderBy(noteProgressTable.updatedAt);

  res.json(GetNoteProgressResponse.parse(progress.map(serializeProgress)));
});

router.patch("/notes/progress", requireAuth, async (req, res): Promise<void> => {
  const parsed = UpsertNoteProgressBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const callerId = res.locals["userId"] as string;
  if (callerId !== parsed.data.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const existing = await db
    .select()
    .from(noteProgressTable)
    .where(
      and(
        eq(noteProgressTable.userId, parsed.data.userId),
        eq(noteProgressTable.noteId, parsed.data.noteId)
      )
    );

  let result: typeof noteProgressTable.$inferSelect;
  if (existing.length > 0) {
    const [updated] = await db
      .update(noteProgressTable)
      .set({
        lastPage: parsed.data.lastPage,
        totalPages: parsed.data.totalPages,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(noteProgressTable.userId, parsed.data.userId),
          eq(noteProgressTable.noteId, parsed.data.noteId)
        )
      )
      .returning();
    result = updated;
  } else {
    const [created] = await db
      .insert(noteProgressTable)
      .values({
        id: randomUUID(),
        userId: parsed.data.userId,
        noteId: parsed.data.noteId,
        lastPage: parsed.data.lastPage,
        totalPages: parsed.data.totalPages,
      })
      .returning();
    result = created;
  }

  res.json(UpsertNoteProgressResponse.parse(serializeProgress(result)));
});

// ─── Bookmarks (must come before /notes/:id) ─────────────────────────────────

router.get("/notes/bookmarks/:userId/:noteId", requireAuth, async (req, res): Promise<void> => {
  const params = GetNoteBookmarksParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const callerId = res.locals["userId"] as string;
  if (callerId !== params.data.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const bookmarks = await db
    .select()
    .from(noteBookmarksTable)
    .where(
      and(
        eq(noteBookmarksTable.userId, params.data.userId),
        eq(noteBookmarksTable.noteId, params.data.noteId)
      )
    )
    .orderBy(noteBookmarksTable.page);

  res.json(GetNoteBookmarksResponse.parse(bookmarks.map(serializeBookmark)));
});

router.post("/notes/bookmarks", requireAuth, async (req, res): Promise<void> => {
  const parsed = AddNoteBookmarkBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const callerId = res.locals["userId"] as string;
  if (callerId !== parsed.data.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [bookmark] = await db
    .insert(noteBookmarksTable)
    .values({
      id: randomUUID(),
      userId: parsed.data.userId,
      noteId: parsed.data.noteId,
      page: parsed.data.page,
      label: parsed.data.label ?? null,
    })
    .onConflictDoNothing()
    .returning();

  if (!bookmark) {
    const [existing] = await db
      .select()
      .from(noteBookmarksTable)
      .where(
        and(
          eq(noteBookmarksTable.userId, parsed.data.userId),
          eq(noteBookmarksTable.noteId, parsed.data.noteId),
          eq(noteBookmarksTable.page, parsed.data.page)
        )
      );
    res.status(201).json(serializeBookmark(existing));
    return;
  }

  res.status(201).json(serializeBookmark(bookmark));
});

router.delete("/notes/bookmarks/:userId/:noteId/:page", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteNoteBookmarkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const callerId = res.locals["userId"] as string;
  if (callerId !== params.data.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  await db
    .delete(noteBookmarksTable)
    .where(
      and(
        eq(noteBookmarksTable.userId, params.data.userId),
        eq(noteBookmarksTable.noteId, params.data.noteId),
        eq(noteBookmarksTable.page, Number(params.data.page))
      )
    );

  res.sendStatus(204);
});

// ─── Track view (must come before /notes/:id to avoid :id = "track") ─────────

router.post("/notes/:id/track", optionalAuth, async (req, res): Promise<void> => {
  const params = TrackNoteViewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = TrackNoteViewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [note] = await db
    .update(notesTable)
    .set({ downloadCount: sql`${notesTable.downloadCount} + 1` })
    .where(eq(notesTable.id, params.data.id))
    .returning({ downloadCount: notesTable.downloadCount });

  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  // Auto-increment daily "reading" goal — only for the authenticated caller,
  // never trusting a userId from the request body (access-control safety).
  const callerId = res.locals["userId"] as string | undefined;
  if (callerId) {
    await incrementGoalProgress(callerId, "reading");
  }

  res.json(TrackNoteViewResponse.parse({ viewCount: note.downloadCount }));
});

// ─── Generic note CRUD (/notes/:id must come last) ────────────────────────────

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
