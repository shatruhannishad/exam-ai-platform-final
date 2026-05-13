import { Router, type IRouter } from "express";
import { eq, sql, and, ilike } from "drizzle-orm";
import { db, examCategoriesTable, mockTestsTable, questionsTable } from "@workspace/db";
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
} from "@workspace/api-zod";
import { randomUUID } from "crypto";

const router: IRouter = Router();

router.get("/exams/categories", async (_req, res): Promise<void> => {
  const categories = await db.select().from(examCategoriesTable).orderBy(examCategoriesTable.name);
  res.json(GetExamCategoriesResponse.parse(categories));
});

router.get("/exams/mock-tests", async (req, res): Promise<void> => {
  const parsed = GetMockTestsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { category, isPremium, limit } = parsed.data;

  const conditions = [];
  if (category) conditions.push(eq(mockTestsTable.category, category));
  if (isPremium !== null && isPremium !== undefined) conditions.push(eq(mockTestsTable.isPremium, isPremium));

  const rows = await db
    .select()
    .from(mockTestsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${mockTestsTable.createdAt} desc`)
    .limit(limit ?? 20);

  res.json(GetMockTestsResponse.parse(rows));
});

router.get("/exams/mock-tests/:id", async (req, res): Promise<void> => {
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

  const questionIds = test.questionIds as string[];
  const questions = questionIds.length > 0
    ? await db.select().from(questionsTable).where(
        sql`${questionsTable.id} = ANY(${questionIds})`
      )
    : await db.select().from(questionsTable).where(eq(questionsTable.category, test.category)).limit(test.totalQuestions);

  const detail = {
    ...test,
    questions: questions.map((q) => ({
      ...q,
      options: q.options as string[],
      tags: q.tags as string[],
    })),
  };

  res.json(GetMockTestResponse.parse(detail));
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
    questions: rows.map((q) => ({ ...q, options: q.options as string[], tags: q.tags as string[] })),
    total: Number(countRow?.count ?? 0),
    offset: offset ?? 0,
    limit: limit ?? 20,
  }));
});

router.post("/exams/questions", async (req, res): Promise<void> => {
  const parsed = CreateQuestionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [question] = await db
    .insert(questionsTable)
    .values({ id: randomUUID(), ...parsed.data })
    .returning();

  res.status(201).json(GetQuestionResponse.parse({ ...question, options: question.options as string[], tags: question.tags as string[] }));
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

  res.json(GetQuestionResponse.parse({ ...question, options: question.options as string[], tags: question.tags as string[] }));
});

router.patch("/exams/questions/:id", async (req, res): Promise<void> => {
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

  res.json(UpdateQuestionResponse.parse({ ...question, options: question.options as string[], tags: question.tags as string[] }));
});

router.delete("/exams/questions/:id", async (req, res): Promise<void> => {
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

export default router;
