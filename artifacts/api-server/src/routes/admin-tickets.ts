import { Router, type IRouter } from "express";
import { db, supportTicketsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import {
  CreateSupportTicketBody,
  ListAdminTicketsQueryParams,
  ListAdminTicketsResponse,
  UpdateAdminTicketBody,
  UpdateAdminTicketResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/support/tickets", async (req, res): Promise<void> => {
  const parsed = CreateSupportTicketBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const d = parsed.data;
  const [ticket] = await db.insert(supportTicketsTable).values({
    id: randomUUID(),
    userId: d.userId,
    userEmail: d.userEmail ?? null,
    subject: d.subject,
    message: d.message,
    status: "open",
  }).returning();

  res.status(201).json(UpdateAdminTicketResponse.parse({
    id: ticket.id,
    userId: ticket.userId,
    userEmail: ticket.userEmail ?? null,
    subject: ticket.subject,
    message: ticket.message,
    status: ticket.status,
    adminNote: ticket.adminNote ?? null,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
  }));
});

router.get("/admin/tickets", async (req, res): Promise<void> => {
  const parsed = ListAdminTicketsQueryParams.safeParse(req.query);
  const status = parsed.success ? (parsed.data.status ?? undefined) : undefined;
  const limit = parsed.success && parsed.data.limit ? Number(parsed.data.limit) : 20;
  const offset = parsed.success && parsed.data.offset ? Number(parsed.data.offset) : 0;

  const whereClause = status ? eq(supportTicketsTable.status, status) : undefined;

  const [countRow, rows] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(supportTicketsTable).where(whereClause),
    db.select().from(supportTicketsTable).where(whereClause).orderBy(desc(supportTicketsTable.createdAt)).limit(limit).offset(offset),
  ]);

  const tickets = rows.map(t => ({
    id: t.id,
    userId: t.userId,
    userEmail: t.userEmail ?? null,
    subject: t.subject,
    message: t.message,
    status: t.status,
    adminNote: t.adminNote ?? null,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }));

  res.json(ListAdminTicketsResponse.parse({ tickets, total: Number(countRow[0]?.count ?? 0) }));
});

router.patch("/admin/tickets/:id", async (req, res): Promise<void> => {
  const { id } = req.params;
  const parsed = UpdateAdminTicketBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const [existing] = await db.select().from(supportTicketsTable).where(eq(supportTicketsTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "Ticket not found" });
    return;
  }

  const d = parsed.data;
  const updateData: Partial<typeof supportTicketsTable.$inferInsert> = {
    updatedAt: new Date(),
  };
  if (d.status !== undefined) updateData.status = d.status;
  if ("adminNote" in d) updateData.adminNote = d.adminNote ?? null;

  const [updated] = await db.update(supportTicketsTable).set(updateData).where(eq(supportTicketsTable.id, id)).returning();

  res.json(UpdateAdminTicketResponse.parse({
    id: updated.id,
    userId: updated.userId,
    userEmail: updated.userEmail ?? null,
    subject: updated.subject,
    message: updated.message,
    status: updated.status,
    adminNote: updated.adminNote ?? null,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  }));
});

export default router;
