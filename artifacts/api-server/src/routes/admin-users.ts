import { Router, type IRouter } from "express";
import { db, usersTable, leaderboardTable } from "@workspace/db";
import { eq, ilike, or, and, sql, desc } from "drizzle-orm";
import {
  ListAdminUsersQueryParams,
  ListAdminUsersResponse,
  UpdateAdminUserBody,
  UpdateAdminUserResponse,
} from "@workspace/api-zod";
import { requireSuperAdmin } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/admin/users", async (req, res): Promise<void> => {
  const parsed = ListAdminUsersQueryParams.safeParse(req.query);
  const search = parsed.success ? (parsed.data.search ?? undefined) : undefined;
  const limit = parsed.success && parsed.data.limit ? Number(parsed.data.limit) : 20;
  const offset = parsed.success && parsed.data.offset ? Number(parsed.data.offset) : 0;

  const whereConditions = [];

  if (search) {
    whereConditions.push(
      or(
        ilike(usersTable.email, `%${search}%`),
        ilike(usersTable.displayName, `%${search}%`),
      )
    );
  }

  const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;

  const [countRow, rows, lbRows] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(usersTable).where(whereClause),
    db.select().from(usersTable).where(whereClause).orderBy(desc(usersTable.createdAt)).limit(limit).offset(offset),
    db.select({ userId: leaderboardTable.userId, xp: leaderboardTable.xp, testsAttempted: leaderboardTable.testsAttempted }).from(leaderboardTable),
  ]);

  const lbMap: Record<string, { xp: number; testsAttempted: number }> = {};
  for (const lb of lbRows) lbMap[lb.userId] = { xp: lb.xp, testsAttempted: lb.testsAttempted };

  const users = rows.map(u => ({
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    photoURL: u.photoURL ?? null,
    role: u.role,
    adminRole: u.adminRole ?? null,
    isPremium: u.isPremium,
    premiumPlan: u.premiumPlan ?? null,
    premiumExpiry: u.premiumExpiry ? u.premiumExpiry.toISOString() : null,
    isBanned: u.isBanned,
    xp: lbMap[u.id]?.xp ?? 0,
    testsAttempted: lbMap[u.id]?.testsAttempted ?? 0,
    createdAt: u.createdAt.toISOString(),
    lastLoginAt: u.lastLoginAt.toISOString(),
  }));

  res.json(ListAdminUsersResponse.parse({ users, total: Number(countRow[0]?.count ?? 0) }));
});

router.patch("/admin/users/:id", requireSuperAdmin, async (req, res): Promise<void> => {
  const id = req.params["id"] as string;
  const parsed = UpdateAdminUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!existing) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const updateData: Partial<typeof usersTable.$inferInsert> = {};
  if (parsed.data.isBanned !== undefined) updateData.isBanned = parsed.data.isBanned;
  if (parsed.data.isPremium !== undefined) updateData.isPremium = parsed.data.isPremium;
  if ("premiumPlan" in parsed.data) updateData.premiumPlan = parsed.data.premiumPlan ?? undefined;
  if ("adminRole" in parsed.data) updateData.adminRole = parsed.data.adminRole ?? undefined;

  if (Object.keys(updateData).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  await db.update(usersTable).set(updateData).where(eq(usersTable.id, id));

  const [updated] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  const [lb] = await db.select({ xp: leaderboardTable.xp, testsAttempted: leaderboardTable.testsAttempted }).from(leaderboardTable).where(eq(leaderboardTable.userId, id));

  res.json(UpdateAdminUserResponse.parse({
    id: updated.id,
    email: updated.email,
    displayName: updated.displayName,
    photoURL: updated.photoURL ?? null,
    role: updated.role,
    adminRole: updated.adminRole ?? null,
    isPremium: updated.isPremium,
    premiumPlan: updated.premiumPlan ?? null,
    premiumExpiry: updated.premiumExpiry ? updated.premiumExpiry.toISOString() : null,
    isBanned: updated.isBanned,
    xp: lb?.xp ?? 0,
    testsAttempted: lb?.testsAttempted ?? 0,
    createdAt: updated.createdAt.toISOString(),
    lastLoginAt: updated.lastLoginAt.toISOString(),
  }));
});

export default router;
