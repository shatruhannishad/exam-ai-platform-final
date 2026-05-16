import { Router, type IRouter } from "express";
import {
  db,
  pdfPurchasesTable,
  notesTable,
  mockTestsTable,
  usersTable,
  subscriptionsTable,
  quizResultsTable,
} from "@workspace/db";
import { sql, eq, gte, desc } from "drizzle-orm";
import { createHash } from "crypto";
import {
  GetAdminRevenueQueryParams,
  GetAdminRevenueResponse,
  GetAdminTopContentResponse,
  GetAllPurchasesQueryParams,
  GetAllPurchasesResponse,
  GetAdminMonthlyRevenueResponse,
  GetAdminUserGrowthResponse,
  GetAdminActivityResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME ?? process.env.VITE_CLOUDINARY_CLOUD_NAME ?? "";
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY ?? "";
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET ?? "";

function cloudinarySign(params: Record<string, string | number>): string {
  const sorted = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1")
    .update(sorted + CLOUDINARY_API_SECRET)
    .digest("hex");
}

router.get("/admin/cloudinary-image-signature", (req, res): void => {
  if (!CLOUDINARY_API_SECRET || !CLOUDINARY_API_KEY || !CLOUDINARY_CLOUD_NAME) {
    res.status(503).json({ error: "Cloudinary not configured" });
    return;
  }
  const { public_id } = req.query as { public_id?: string };
  if (!public_id) {
    res.status(400).json({ error: "public_id is required" });
    return;
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "examai-banners";
  const resource_type = "image";
  const signParams: Record<string, string | number> = {
    folder,
    public_id,
    resource_type,
    timestamp,
  };
  const sorted = Object.keys(signParams)
    .sort()
    .map((k) => `${k}=${signParams[k]}`)
    .join("&");
  const signature = createHash("sha1")
    .update(sorted + CLOUDINARY_API_SECRET)
    .digest("hex");
  res.json({
    signature,
    timestamp,
    apiKey: CLOUDINARY_API_KEY,
    cloudName: CLOUDINARY_CLOUD_NAME,
    folder,
    resource_type,
  });
});

router.get("/admin/cloudinary-signature", (req, res): void => {
  if (!CLOUDINARY_API_SECRET || !CLOUDINARY_API_KEY || !CLOUDINARY_CLOUD_NAME) {
    res.status(503).json({ error: "Cloudinary not configured" });
    return;
  }
  const { public_id } = req.query as { public_id?: string };
  if (!public_id) {
    res.status(400).json({ error: "public_id is required" });
    return;
  }
  // Generate timestamp as late as possible — right before signing
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "examai-pdfs";

  // Signed params for Cloudinary REST API v1_1 authenticated upload.
  // Rules: sign everything EXCEPT file, api_key, resource_type, type, signature.
  // expiration is NOT a valid REST API upload parameter — omitting it prevents
  // hash mismatch (Cloudinary excludes unknown params from its verification).
  const signParams: Record<string, string | number> = {
    folder,
    public_id,
    timestamp,
  };

  // Build the exact string Cloudinary expects: alphabetical key=value pairs
  const sortedString = Object.keys(signParams)
    .sort()
    .map((k) => `${k}=${signParams[k]}`)
    .join("&");

  req.log.info(
    { signedString: sortedString, timestamp, public_id, folder },
    "cloudinary-signature: string being signed (no secret)",
  );

  const signature = createHash("sha1")
    .update(sortedString + CLOUDINARY_API_SECRET)
    .digest("hex");

  req.log.info({ signature, timestamp, public_id, folder }, "cloudinary-signature generated");

  res.json({
    signature,
    timestamp,
    apiKey: CLOUDINARY_API_KEY,
    cloudName: CLOUDINARY_CLOUD_NAME,
    folder,
  });
});

router.delete("/admin/cloudinary-delete", async (req, res): Promise<void> => {
  if (!CLOUDINARY_API_SECRET || !CLOUDINARY_API_KEY || !CLOUDINARY_CLOUD_NAME) {
    res.status(503).json({ error: "Cloudinary not configured" });
    return;
  }
  const { publicId } = req.body as { publicId?: string };
  if (!publicId) {
    res.status(400).json({ error: "publicId is required" });
    return;
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = cloudinarySign({ public_id: publicId, timestamp });

  const body = new URLSearchParams({
    public_id: publicId,
    api_key: CLOUDINARY_API_KEY,
    timestamp: String(timestamp),
    signature,
  });

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/raw/destroy`,
    { method: "POST", body },
  );
  const data = (await response.json()) as { result?: string };
  if (data.result === "ok" || data.result === "not found") {
    res.json({ ok: true });
    return;
  }
  res.status(500).json({ error: "Cloudinary delete failed", detail: data });
});

router.get("/admin/revenue", async (req, res): Promise<void> => {
  const parsed = GetAdminRevenueQueryParams.safeParse(req.query);
  const days =
    parsed.success && parsed.data.days ? Number(parsed.data.days) : 30;

  const since = new Date();
  since.setDate(since.getDate() - days);

  const allPurchases = await db
    .select()
    .from(pdfPurchasesTable)
    .where(gte(pdfPurchasesTable.createdAt, since))
    .orderBy(desc(pdfPurchasesTable.createdAt));

  const paid = allPurchases.filter((p) => p.status === "paid");
  const totalRevenue = paid.reduce((s, p) => s + (p.amount ?? 0), 0);
  const pendingRevenue = allPurchases
    .filter((p) => p.status === "pending")
    .reduce((s, p) => s + (p.amount ?? 0), 0);
  const totalPurchases = paid.length;
  const averageOrderValue =
    totalPurchases > 0 ? totalRevenue / totalPurchases : 0;

  // Build daily revenue for the date range
  const dailyMap: Record<string, { revenue: number; purchases: number }> = {};
  for (let i = Math.min(days - 1, 29); i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dailyMap[d.toISOString().slice(0, 10)] = { revenue: 0, purchases: 0 };
  }
  for (const p of paid) {
    const key = p.createdAt.toISOString().slice(0, 10);
    if (dailyMap[key]) {
      dailyMap[key].revenue += p.amount ?? 0;
      dailyMap[key].purchases += 1;
    }
  }
  const dailyRevenue = Object.entries(dailyMap).map(([date, v]) => ({
    date,
    ...v,
  }));

  // Revenue by category — batch note lookup
  const noteIds = [...new Set(paid.map((p) => p.noteId))];
  const noteRows =
    noteIds.length > 0
      ? await db
          .select({ id: notesTable.id, category: notesTable.category })
          .from(notesTable)
      : [];
  const noteCatMap: Record<string, string> = {};
  for (const n of noteRows) noteCatMap[n.id] = n.category;

  const catMap: Record<string, { revenue: number; purchases: number }> = {};
  for (const p of paid) {
    const cat = noteCatMap[p.noteId] ?? "Unknown";
    if (!catMap[cat]) catMap[cat] = { revenue: 0, purchases: 0 };
    catMap[cat].revenue += p.amount ?? 0;
    catMap[cat].purchases += 1;
  }
  const revenueByCategory = Object.entries(catMap).map(([category, v]) => ({
    category,
    ...v,
  }));

  res.json(
    GetAdminRevenueResponse.parse({
      totalRevenue,
      totalPurchases,
      averageOrderValue,
      pendingRevenue,
      dailyRevenue,
      revenueByCategory,
    }),
  );
});

router.get("/admin/top-content", async (_req, res): Promise<void> => {
  const [topNoteRows, topTestRows, purchaseRows] = await Promise.all([
    db
      .select()
      .from(notesTable)
      .orderBy(desc(notesTable.downloadCount))
      .limit(10),
    db
      .select()
      .from(mockTestsTable)
      .orderBy(desc(mockTestsTable.attemptCount))
      .limit(10),
    db
      .select({
        noteId: pdfPurchasesTable.noteId,
        amount: pdfPurchasesTable.amount,
      })
      .from(pdfPurchasesTable)
      .where(eq(pdfPurchasesTable.status, "paid")),
  ]);

  const revenueByNote: Record<string, number> = {};
  for (const p of purchaseRows) {
    revenueByNote[p.noteId] = (revenueByNote[p.noteId] ?? 0) + (p.amount ?? 0);
  }

  const topNotes = topNoteRows.map((n) => ({
    id: n.id,
    title: n.title,
    category: n.category,
    count: n.downloadCount,
    revenue: revenueByNote[n.id] ?? 0,
  }));
  const topTests = topTestRows.map((t) => ({
    id: t.id,
    title: t.title,
    category: t.category,
    count: t.attemptCount,
    revenue: 0,
  }));

  res.json(GetAdminTopContentResponse.parse({ topNotes, topTests }));
});

router.get("/payments/all-purchases", async (req, res): Promise<void> => {
  const parsed = GetAllPurchasesQueryParams.safeParse(req.query);
  const limit =
    parsed.success && parsed.data.limit ? Number(parsed.data.limit) : 50;
  const offset =
    parsed.success && parsed.data.offset ? Number(parsed.data.offset) : 0;
  const statusFilter = parsed.success
    ? (parsed.data.status ?? undefined)
    : undefined;

  const [countRow, rows, noteRows] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(pdfPurchasesTable),
    db
      .select()
      .from(pdfPurchasesTable)
      .where(
        statusFilter ? eq(pdfPurchasesTable.status, statusFilter) : undefined,
      )
      .orderBy(desc(pdfPurchasesTable.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ id: notesTable.id, title: notesTable.title }).from(notesTable),
  ]);

  const noteTitleMap: Record<string, string> = {};
  for (const n of noteRows) noteTitleMap[n.id] = n.title;

  const purchases = rows.map((r) => ({
    id: r.id,
    userId: r.userId,
    noteId: r.noteId,
    noteTitle: noteTitleMap[r.noteId] ?? null,
    amount: r.amount ?? 0,
    razorpayOrderId: r.razorpayOrderId ?? null,
    razorpayPaymentId: r.razorpayPaymentId ?? null,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
  }));

  res.json(
    GetAllPurchasesResponse.parse({
      purchases,
      total: Number(countRow[0]?.count ?? 0),
    }),
  );
});

router.get("/admin/monthly-revenue", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      month: sql<string>`to_char(${pdfPurchasesTable.createdAt}, 'YYYY-MM')`,
      revenue: sql<number>`coalesce(sum(${pdfPurchasesTable.amount}), 0)`,
      purchases: sql<number>`count(*)`,
    })
    .from(pdfPurchasesTable)
    .where(eq(pdfPurchasesTable.status, "paid"))
    .groupBy(sql`to_char(${pdfPurchasesTable.createdAt}, 'YYYY-MM')`)
    .orderBy(sql`to_char(${pdfPurchasesTable.createdAt}, 'YYYY-MM')`);

  const subRows = await db
    .select({
      month: sql<string>`to_char(${subscriptionsTable.createdAt}, 'YYYY-MM')`,
      revenue: sql<number>`coalesce(sum(${subscriptionsTable.amount}), 0)`,
      purchases: sql<number>`count(*)`,
    })
    .from(subscriptionsTable)
    .where(eq(subscriptionsTable.status, "active"))
    .groupBy(sql`to_char(${subscriptionsTable.createdAt}, 'YYYY-MM')`)
    .orderBy(sql`to_char(${subscriptionsTable.createdAt}, 'YYYY-MM')`);

  const merged: Record<string, { revenue: number; purchases: number }> = {};
  for (const r of rows)
    merged[r.month] = {
      revenue: Number(r.revenue),
      purchases: Number(r.purchases),
    };
  for (const r of subRows) {
    if (merged[r.month]) {
      merged[r.month].revenue += Number(r.revenue);
      merged[r.month].purchases += Number(r.purchases);
    } else {
      merged[r.month] = {
        revenue: Number(r.revenue),
        purchases: Number(r.purchases),
      };
    }
  }

  const result = Object.entries(merged)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({ month, ...v }));
  res.json(GetAdminMonthlyRevenueResponse.parse(result));
});

router.get("/admin/user-growth", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      month: sql<string>`to_char(${usersTable.createdAt}, 'YYYY-MM')`,
      newUsers: sql<number>`count(*)`,
    })
    .from(usersTable)
    .groupBy(sql`to_char(${usersTable.createdAt}, 'YYYY-MM')`)
    .orderBy(sql`to_char(${usersTable.createdAt}, 'YYYY-MM')`);

  let runningTotal = 0;
  const result = rows.map((r) => {
    runningTotal += Number(r.newUsers);
    return {
      month: r.month,
      newUsers: Number(r.newUsers),
      totalUsers: runningTotal,
    };
  });

  res.json(GetAdminUserGrowthResponse.parse(result));
});

router.get("/admin/activity", async (_req, res): Promise<void> => {
  const [signups, submissions, payments] = await Promise.all([
    db
      .select({
        id: usersTable.id,
        email: usersTable.email,
        displayName: usersTable.displayName,
        createdAt: usersTable.createdAt,
      })
      .from(usersTable)
      .orderBy(desc(usersTable.createdAt))
      .limit(10),
    db
      .select({
        id: quizResultsTable.id,
        userId: quizResultsTable.userId,
        createdAt: quizResultsTable.createdAt,
      })
      .from(quizResultsTable)
      .orderBy(desc(quizResultsTable.createdAt))
      .limit(10),
    db
      .select({
        id: pdfPurchasesTable.id,
        userId: pdfPurchasesTable.userId,
        amount: pdfPurchasesTable.amount,
        createdAt: pdfPurchasesTable.createdAt,
      })
      .from(pdfPurchasesTable)
      .where(eq(pdfPurchasesTable.status, "paid"))
      .orderBy(desc(pdfPurchasesTable.createdAt))
      .limit(10),
  ]);

  const events: Array<{
    id: string;
    type: "signup" | "test_submitted" | "payment_received";
    description: string;
    userId: string | null;
    userEmail: string | null;
    amount: number | null;
    createdAt: string;
  }> = [];

  for (const u of signups) {
    events.push({
      id: `signup-${u.id}`,
      type: "signup",
      description: `New user registered: ${u.displayName || u.email}`,
      userId: u.id,
      userEmail: u.email,
      amount: null,
      createdAt: u.createdAt.toISOString(),
    });
  }
  for (const s of submissions) {
    events.push({
      id: `test-${s.id}`,
      type: "test_submitted",
      description: "Mock test submitted",
      userId: s.userId,
      userEmail: null,
      amount: null,
      createdAt: s.createdAt.toISOString(),
    });
  }
  for (const p of payments) {
    events.push({
      id: `pay-${p.id}`,
      type: "payment_received",
      description: `Payment received: ₹${p.amount}`,
      userId: p.userId,
      userEmail: null,
      amount: p.amount ?? null,
      createdAt: p.createdAt.toISOString(),
    });
  }

  events.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(GetAdminActivityResponse.parse(events.slice(0, 20)));
});

export default router;
