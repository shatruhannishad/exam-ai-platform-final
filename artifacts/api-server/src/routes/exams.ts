import { Router, type IRouter } from "express";
import { eq, sql, and, ilike, inArray } from "drizzle-orm";
import { db, examCategoriesTable, mockTestsTable, questionsTable } from "@workspace/db";
import { requireAuth, requireAdmin, optionalAuth } from "../middlewares/requireAuth";
import { checkUserPremium } from "../lib/premiumAccess";
import {
  GetMockTestsQueryParams,
  GetMockTestsResponse,
  GetMockTestParams,
  GetMockTestResponse,
  ListQuestionsQueryParams,
  ListQuestionsResponse,
  CreateQuestionBody,
  GetQuestionParams,
  GetQuestionResponse,
  UpdateQuestionParams,
  UpdateQuestionBody,
  UpdateQuestionResponse,
  DeleteQuestionParams,
  GetExamCategoriesResponse,
  GetExamCategoriesResponseItem,
  GetSubcategoriesQueryParams,
  GetSubcategoriesResponse,
  GetPracticeQuestionsQueryParams,
  GetPracticeQuestionsResponse,
  CreateMockTestBody,
  GetMockTestsResponseItem,
  UpdateMockTestParams,
  UpdateMockTestBody,
  UpdateMockTestResponse,
  DeleteMockTestParams,
  CreateCategoryBody,
  UpdateCategoryParams,
  UpdateCategoryBody,
  UpdateCategoryResponse,
  DeleteCategoryParams,
  BulkImportQuestionsBody,
  BulkImportQuestionsResponse,
  BulkDeleteQuestionsBody,
  PreviewBulkImportBody,
  PreviewBulkImportResponse,
} from "@workspace/api-zod";
import { randomUUID } from "crypto";

const router: IRouter = Router();

function parseQuestion(q: Record<string, unknown>) {
  return {
    ...q,
    options: q["options"] as string[],
    tags: (q["tags"] ?? []) as string[],
  };
}

router.get("/exams/categories", async (_req, res): Promise<void> => {
  const categories = await db.select().from(examCategoriesTable)
    .where(sql`${examCategoriesTable.parentSlug} IS NULL`)
    .orderBy(examCategoriesTable.name);
  res.json(GetExamCategoriesResponse.parse(
    categories.map(c => ({ ...c, createdAt: c.createdAt.toISOString() }))
  ));
});

router.get("/exams/category-stats", async (req, res): Promise<void> => {
  const category = String(req.query["category"] ?? "");
  if (!category) {
    res.status(400).json({ error: "category is required" });
    return;
  }
  const rows = await db
    .select({ difficulty: questionsTable.difficulty, count: sql<number>`count(*)` })
    .from(questionsTable)
    .where(eq(questionsTable.category, category))
    .groupBy(questionsTable.difficulty);

  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.difficulty ?? "medium"] = Number(r.count);
  res.json({
    category,
    total: Object.values(counts).reduce((a, b) => a + b, 0),
    easy: counts["easy"] ?? 0,
    medium: counts["medium"] ?? 0,
    hard: counts["hard"] ?? 0,
  });
});

router.get("/exams/categories/by-slug/:slug", async (req, res): Promise<void> => {
  const { slug } = req.params;
  const rows = await db
    .select()
    .from(examCategoriesTable)
    .where(eq(examCategoriesTable.slug, slug))
    .limit(1);
  if (rows.length === 0) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  const c = rows[0];
  res.json({ ...c, createdAt: c.createdAt.toISOString() });
});

router.get("/exams/subcategories", async (req, res): Promise<void> => {
  const parsed = GetSubcategoriesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const rows = await db
    .select()
    .from(examCategoriesTable)
    .where(eq(examCategoriesTable.parentSlug, parsed.data.parentSlug))
    .orderBy(examCategoriesTable.name);
  res.json(GetSubcategoriesResponse.parse(
    rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString() }))
  ));
});

router.get("/exams/practice", async (req, res): Promise<void> => {
  const parsed = GetPracticeQuestionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { category, subject, difficulty, limit } = parsed.data;
  const conditions = [];
  if (category) conditions.push(eq(questionsTable.category, category));
  if (subject) conditions.push(eq(questionsTable.subject, subject));
  if (difficulty) conditions.push(eq(questionsTable.difficulty, difficulty));

  const rows = await db
    .select()
    .from(questionsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`RANDOM()`)
    .limit(limit ?? 10);

  res.json(GetPracticeQuestionsResponse.parse(rows.map(parseQuestion)));
});

router.get("/exams/mock-tests", optionalAuth, async (req, res): Promise<void> => {
  const parsed = GetMockTestsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { category, search, isPremium, limit } = parsed.data;

  // If the caller is explicitly filtering for premium-only tests, enforce access
  const callerId = res.locals["userId"] as string | undefined;
  if (isPremium === true) {
    if (!callerId) {
      res.status(403).json({ error: "Authentication required to browse premium tests" });
      return;
    }
    const isActivePremium = await checkUserPremium(callerId);
    if (!isActivePremium) {
      res.status(403).json({ error: "Premium subscription required to browse premium tests" });
      return;
    }
  }

  const conditions = [];
  if (category) conditions.push(eq(mockTestsTable.category, category));
  if (search) conditions.push(ilike(mockTestsTable.title, `%${search}%`));
  if (isPremium !== null && isPremium !== undefined) conditions.push(eq(mockTestsTable.isPremium, isPremium));

  let rows;
  try {
    rows = await db
      .select()
      .from(mockTestsTable)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(sql`${mockTestsTable.createdAt} desc`)
      .limit(limit ?? 20);
  } catch (err) {
    req.log.error({ err }, "mock-tests db query failed");
    res.json([]);
    return;
  }

  res.json(GetMockTestsResponse.parse(rows));
});

router.get("/exams/mock-tests/:id", optionalAuth, async (req, res): Promise<void> => {
  const params = GetMockTestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [test] = await db.select().from(mockTestsTable).where(eq(mockTestsTable.id, params.data.id));
  if (!test) {
    res.status(404).json({ error: "Mock test not found" });
    return;
  }

  if (test.isPremium) {
    const userId = res.locals["userId"] as string | undefined;
    if (!userId) {
      res.status(401).json({ error: "Authentication required to access this test" });
      return;
    }
    const isActivePremium = await checkUserPremium(userId);
    if (!isActivePremium) {
      res.status(403).json({ error: "Premium subscription required to access this test" });
      return;
    }
  }

  const questionIds = test.questionIds as string[];
  const questions = questionIds.length > 0
    ? await db.select().from(questionsTable).where(inArray(questionsTable.id, questionIds))
    : await db.select().from(questionsTable).where(eq(questionsTable.category, test.category)).limit(test.totalQuestions);

  res.json(GetMockTestResponse.parse({ ...test, questions: questions.map(parseQuestion) }));
});

router.get("/exams/questions", async (req, res): Promise<void> => {
  const parsed = ListQuestionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { category, subject, difficulty, limit, offset } = parsed.data;
  const conditions = [];
  if (category) conditions.push(eq(questionsTable.category, category));
  if (subject) conditions.push(eq(questionsTable.subject, subject));
  if (difficulty) conditions.push(eq(questionsTable.difficulty, difficulty));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, [countRow]] = await Promise.all([
    db.select().from(questionsTable).where(whereClause).limit(limit ?? 20).offset(offset ?? 0),
    db.select({ count: sql<number>`count(*)` }).from(questionsTable).where(whereClause),
  ]);

  res.json(ListQuestionsResponse.parse({
    questions: rows.map(parseQuestion),
    total: Number(countRow?.count ?? 0),
    offset: offset ?? 0,
    limit: limit ?? 20,
  }));
});

router.post("/exams/questions", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateQuestionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const d = parsed.data;
  const subject: string = d.subject ?? "General";
  const difficulty: string = d.difficulty ?? "medium";
  const [question] = await db
    .insert(questionsTable)
    .values({ id: randomUUID(), ...d, subject, difficulty })
    .returning();

  res.status(201).json(GetQuestionResponse.parse(parseQuestion(question as Record<string, unknown>)));
});

router.get("/exams/questions/:id", async (req, res): Promise<void> => {
  const params = GetQuestionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [question] = await db.select().from(questionsTable).where(eq(questionsTable.id, params.data.id));
  if (!question) {
    res.status(404).json({ error: "Question not found" });
    return;
  }

  res.json(GetQuestionResponse.parse(parseQuestion(question as Record<string, unknown>)));
});

router.patch("/exams/questions/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateQuestionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateQuestionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [question] = await db
    .update(questionsTable)
    .set(parsed.data)
    .where(eq(questionsTable.id, params.data.id))
    .returning();

  if (!question) {
    res.status(404).json({ error: "Question not found" });
    return;
  }

  res.json(UpdateQuestionResponse.parse(parseQuestion(question as Record<string, unknown>)));
});

// Bulk delete MUST be registered before /:id to prevent "bulk" being matched as an id
router.delete("/exams/questions/bulk", requireAdmin, async (req, res): Promise<void> => {
  const parsed = BulkDeleteQuestionsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { ids } = parsed.data;
  if (ids.length === 0) {
    res.status(400).json({ error: "ids must be a non-empty array" });
    return;
  }
  const deleted = await db
    .delete(questionsTable)
    .where(inArray(questionsTable.id, ids))
    .returning({ id: questionsTable.id });
  res.json({ deleted: deleted.length });
});

router.delete("/exams/questions/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteQuestionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db.delete(questionsTable).where(eq(questionsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Question not found" });
    return;
  }

  res.sendStatus(204);
});

// Category CRUD
router.post("/exams/categories", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateCategoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [cat] = await db
    .insert(examCategoriesTable)
    .values({ id: randomUUID(), ...parsed.data })
    .returning();
  res.status(201).json(GetExamCategoriesResponseItem.parse({ ...cat, createdAt: cat.createdAt.toISOString() }));
});

router.patch("/exams/categories/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateCategoryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCategoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [cat] = await db
    .update(examCategoriesTable)
    .set(parsed.data)
    .where(eq(examCategoriesTable.id, params.data.id))
    .returning();
  if (!cat) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  res.json(UpdateCategoryResponse.parse({ ...cat, createdAt: cat.createdAt.toISOString() }));
});

router.delete("/exams/categories/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteCategoryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(examCategoriesTable)
    .where(eq(examCategoriesTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  res.sendStatus(204);
});

// Bulk import preview (dry-run) — MUST be registered before /exams/questions/bulk
router.post("/exams/questions/bulk/preview", requireAdmin, async (req, res): Promise<void> => {
  const rawItems: unknown[] = Array.isArray(req.body)
    ? req.body
    : Array.isArray((req.body as { questions?: unknown[] }).questions)
      ? (req.body as { questions: unknown[] }).questions
      : [];

  if (rawItems.length === 0) {
    res.status(400).json({ error: "Expected a non-empty array of questions (or { questions: [...] })" });
    return;
  }

  const normalized: Record<string, unknown>[] = rawItems.map((item: unknown) => {
    const obj = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    return {
      ...obj,
      text: obj["text"] ?? obj["question"],
      subject: obj["subject"] ?? "General",
      difficulty: obj["difficulty"] ?? "medium",
    };
  });

  const itemSchema = PreviewBulkImportBody.shape.questions.element;

  type PreviewItem = {
    index: number;
    text: string;
    category: string;
    subject: string;
    difficulty: string;
    valid: boolean;
    errors: string[];
    isDuplicate: boolean;
  };

  const previewItems: PreviewItem[] = [];
  const validTexts: string[] = [];
  const validItemIndices: number[] = [];

  for (let i = 0; i < normalized.length; i++) {
    const itemParsed = itemSchema.safeParse(normalized[i]);
    const rawText = String(normalized[i]["text"] ?? "");
    const rawCategory = String(normalized[i]["category"] ?? "");
    const rawSubject = String(normalized[i]["subject"] ?? "");
    const rawDifficulty = String(normalized[i]["difficulty"] ?? "");

    if (!itemParsed.success) {
      const messages = itemParsed.error.issues
        .map(issue => `${issue.path.join(".") || "value"}: ${issue.message}`)
        .join("; ");
      previewItems.push({
        index: i,
        text: rawText,
        category: rawCategory,
        subject: rawSubject,
        difficulty: rawDifficulty,
        valid: false,
        errors: [messages],
        isDuplicate: false,
      });
    } else {
      const q = itemParsed.data;
      validTexts.push(q.text);
      validItemIndices.push(i);
      previewItems.push({
        index: i,
        text: q.text,
        category: q.category,
        subject: q.subject ?? "General",
        difficulty: q.difficulty ?? "medium",
        valid: true,
        errors: [],
        isDuplicate: false,
      });
    }
  }

  // Batch duplicate check against existing questions
  if (validTexts.length > 0) {
    const existing = await db
      .select({ text: questionsTable.text })
      .from(questionsTable)
      .where(inArray(questionsTable.text, validTexts));
    const existingSet = new Set(existing.map(q => q.text));
    for (const idx of validItemIndices) {
      if (existingSet.has(previewItems[idx].text)) {
        previewItems[idx].isDuplicate = true;
      }
    }
  }

  const validCount = previewItems.filter(it => it.valid && !it.isDuplicate).length;
  const invalidCount = previewItems.filter(it => !it.valid).length;
  const duplicateCount = previewItems.filter(it => it.isDuplicate).length;

  res.json(PreviewBulkImportResponse.parse({ items: previewItems, validCount, invalidCount, duplicateCount }));
});

// Bulk question import (supports ?dryRun=true for validation-only preview, ?upsert=true to update existing)
router.post("/exams/questions/bulk", requireAdmin, async (req, res): Promise<void> => {
  const dryRun = req.query["dryRun"] === "true" || req.query["dryRun"] === "1";
  const upsertMode = req.query["upsert"] === "true" || req.query["upsert"] === "1";

  // Accept both { questions: [...] } wrapper and a bare array
  const rawItems: unknown[] = Array.isArray(req.body)
    ? req.body
    : Array.isArray((req.body as { questions?: unknown[] }).questions)
      ? ((req.body as { questions: unknown[] }).questions)
      : [];

  if (rawItems.length === 0) {
    res.status(400).json({ error: "Expected a non-empty array of questions (or { questions: [...] })" });
    return;
  }

  // Normalise each item: map question→text alias, apply defaults for subject/difficulty
  const normalized = rawItems.map((item: unknown) => {
    const obj = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    return {
      ...obj,
      text: obj["text"] ?? obj["question"],
      subject: obj["subject"] ?? "General",
      difficulty: obj["difficulty"] ?? "medium",
    };
  });

  // Per-item Zod schema derived from the generated body schema
  const itemSchema = BulkImportQuestionsBody.shape.questions.element;

  // Pre-validate all items and collect unique texts for batch duplicate check
  const parsedItems = normalized.map((item, i) => {
    const result = itemSchema.safeParse(item);
    return { index: i, result };
  });

  // Deduplicate within the batch itself: only the first occurrence of each text is checked against the DB
  const seenInBatch = new Map<string, number>(); // text → first occurrence index
  for (const { index: i, result } of parsedItems) {
    if (result.success) {
      const text = (result as { success: true; data: { text: string } }).data.text;
      if (!seenInBatch.has(text)) {
        seenInBatch.set(text, i);
      }
    }
  }

  const uniqueTexts = Array.from(seenInBatch.keys());

  const existingTexts = uniqueTexts.length > 0
    ? new Set(
        (await db.select({ text: questionsTable.text }).from(questionsTable).where(inArray(questionsTable.text, uniqueTexts)))
          .map(q => q.text)
      )
    : new Set<string>();

  // dryRun=true: return per-item preview results without inserting anything
  if (dryRun) {
    type PreviewItem = {
      index: number;
      text: string;
      category: string;
      subject: string;
      difficulty: string;
      valid: boolean;
      errors: string[];
      isDuplicate: boolean;
    };
    const previewItems: PreviewItem[] = normalized.map((item: Record<string, unknown>, i) => {
      const parsed = parsedItems[i].result;
      const rawText = String(item["text"] ?? "");
      const rawCategory = String(item["category"] ?? "");
      const rawSubject = String(item["subject"] ?? "");
      const rawDifficulty = String(item["difficulty"] ?? "");
      if (!parsed.success) {
        const messages = parsed.error.issues
          .map(issue => `${issue.path.join(".") || "value"}: ${issue.message}`)
          .join("; ");
        return { index: i, text: rawText, category: rawCategory, subject: rawSubject, difficulty: rawDifficulty, valid: false, errors: [messages], isDuplicate: false };
      }
      const q = parsed.data;
      // A question is a duplicate if it exists in the DB or appeared earlier in this batch
      const isDuplicate = existingTexts.has(q.text) || seenInBatch.get(q.text) !== i;
      return { index: i, text: q.text, category: q.category, subject: q.subject ?? "General", difficulty: q.difficulty ?? "medium", valid: true, errors: [], isDuplicate };
    });
    const validCount = previewItems.filter(it => it.valid && !it.isDuplicate).length;
    const invalidCount = previewItems.filter(it => !it.valid).length;
    const duplicateCount = previewItems.filter(it => it.isDuplicate).length;
    res.json(PreviewBulkImportResponse.parse({ items: previewItems, validCount, invalidCount, duplicateCount }));
    return;
  }

  let inserted = 0;
  let upserted = 0;
  let failed = 0;
  let duplicates = 0;
  const errors: string[] = [];

  type RowValues = {
    text: string;
    category: string;
    options: string[];
    correctAnswer: number;
    subject: string;
    difficulty: string;
    tags: string[];
    explanation: string | null;
    topic: string | null;
    language: string | undefined;
    marks: number | undefined;
    negativeMarks: number | undefined;
    isPremium: boolean | undefined;
    publishStatus: string | undefined;
  };

  const toInsert: Array<{ id: string } & RowValues> = [];
  const toUpdate: Array<{ rowIdx: number; qText: string; vals: RowValues }> = [];

  for (const { index: i, result: itemParsed } of parsedItems) {
    if (!itemParsed.success) {
      failed++;
      const messages = itemParsed.error.issues
        .map(issue => `${issue.path.join(".") || "value"}: ${issue.message}`)
        .join("; ");
      errors.push(`Question ${i + 1}: ${messages}`);
      continue;
    }
    const q = itemParsed.data;

    if (seenInBatch.get(q.text) !== i) {
      failed++;
      duplicates++;
      errors.push(`Question ${i + 1}: Duplicate within batch — this question text already appears earlier in this import`);
      continue;
    }

    const isExisting = existingTexts.has(q.text);

    if (isExisting && !upsertMode) {
      failed++;
      duplicates++;
      errors.push(`Question ${i + 1}: Duplicate — a question with this text already exists`);
      continue;
    }

    const vals: RowValues = {
      text: q.text,
      category: q.category,
      options: q.options,
      correctAnswer: q.correctAnswer,
      subject: q.subject ?? "General",
      difficulty: q.difficulty ?? "medium",
      tags: q.tags ?? [],
      explanation: q.explanation ?? null,
      topic: q.topic ?? null,
      language: q.language,
      marks: q.marks,
      negativeMarks: q.negativeMarks,
      isPremium: q.isPremium,
      publishStatus: q.publishStatus,
    };

    if (isExisting) {
      toUpdate.push({ rowIdx: i, qText: q.text, vals });
    } else {
      toInsert.push({ id: randomUUID(), ...vals });
    }
  }

  // Batch insert all new questions in a single DB round-trip
  if (toInsert.length > 0) {
    const CHUNK = 500;
    for (let c = 0; c < toInsert.length; c += CHUNK) {
      const chunk = toInsert.slice(c, c + CHUNK);
      try {
        await db.insert(questionsTable).values(chunk);
        inserted += chunk.length;
      } catch {
        // Batch failed — fall back to row-by-row so we get accurate per-row errors
        for (const row of chunk) {
          try {
            await db.insert(questionsTable).values(row);
            inserted++;
          } catch (rowErr) {
            failed++;
            errors.push(`Question "${row.text.slice(0, 60)}": ${rowErr instanceof Error ? rowErr.message : String(rowErr)}`);
          }
        }
      }
    }
  }

  // Run upsert updates in parallel
  await Promise.all(
    toUpdate.map(async ({ rowIdx, qText, vals }) => {
      try {
        await db.update(questionsTable).set(vals).where(eq(questionsTable.text, qText));
        upserted++;
      } catch (e) {
        failed++;
        errors.push(`Question ${rowIdx + 1}: ${e instanceof Error ? e.message : String(e)}`);
      }
    })
  );

  res.json(BulkImportQuestionsResponse.parse({ inserted, upserted, failed, total: normalized.length, duplicates, errors }));
});

router.post("/exams/mock-tests", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateMockTestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [test] = await db
    .insert(mockTestsTable)
    .values({ id: randomUUID(), ...parsed.data })
    .returning();
  res.status(201).json(GetMockTestsResponseItem.parse(test));
});

router.patch("/exams/mock-tests/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateMockTestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateMockTestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [test] = await db
    .update(mockTestsTable)
    .set(parsed.data)
    .where(eq(mockTestsTable.id, params.data.id))
    .returning();
  if (!test) {
    res.status(404).json({ error: "Mock test not found" });
    return;
  }
  res.json(UpdateMockTestResponse.parse(test));
});

router.delete("/exams/mock-tests/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteMockTestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db.delete(mockTestsTable).where(eq(mockTestsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Mock test not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
