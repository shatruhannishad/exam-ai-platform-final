import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, notesTable, pdfPurchasesTable, premiumPlansTable, couponsTable, subscriptionsTable, usersTable } from "@workspace/db";
import { randomUUID, createHmac } from "crypto";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

function getRazorpayKeys() {
  const keyId = process.env["RAZORPAY_KEY_ID"];
  const keySecret = process.env["RAZORPAY_KEY_SECRET"];
  return { keyId, keySecret };
}

router.post("/payments/create-order", async (req, res): Promise<void> => {
  const { noteId, userId } = req.body as { noteId?: string; userId?: string };

  if (!noteId || !userId) {
    res.status(400).json({ error: "noteId and userId are required" });
    return;
  }

  const [note] = await db.select().from(notesTable).where(eq(notesTable.id, noteId));
  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  if (!note.isPremium) {
    res.status(400).json({ error: "This note is free — no payment required" });
    return;
  }

  const [existing] = await db
    .select()
    .from(pdfPurchasesTable)
    .where(and(eq(pdfPurchasesTable.userId, userId), eq(pdfPurchasesTable.noteId, noteId), eq(pdfPurchasesTable.status, "paid")));

  if (existing) {
    res.json({ alreadyPurchased: true, noteId });
    return;
  }

  const { keyId, keySecret } = getRazorpayKeys();
  if (!keyId || !keySecret) {
    res.status(503).json({ error: "Payment gateway not configured. Please contact support." });
    return;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const RazorpayConstructor = require("razorpay") as typeof import("razorpay");
    // @ts-expect-error razorpay default export varies by version
    const Razorpay = RazorpayConstructor.default ?? RazorpayConstructor;
    const instance = new Razorpay({ key_id: keyId, key_secret: keySecret });

    const amountPaise = (note.price ?? 0) * 100;
    const order = await instance.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: `note_${noteId}_${Date.now()}`,
      notes: { noteId, userId },
    });

    const purchaseId = randomUUID();
    await db.insert(pdfPurchasesTable).values({
      id: purchaseId,
      userId,
      noteId,
      amount: note.price ?? 0,
      razorpayOrderId: String(order.id),
      status: "pending",
    });

    res.json({ orderId: order.id, amount: amountPaise, currency: "INR", keyId, noteId, purchaseId });
  } catch (err) {
    req.log.error({ err }, "Failed to create Razorpay order");
    res.status(500).json({ error: "Failed to create payment order" });
  }
});

router.post("/payments/verify", async (req, res): Promise<void> => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, noteId, userId } = req.body as {
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    noteId?: string;
    userId?: string;
  };

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !noteId || !userId) {
    res.status(400).json({ error: "Missing required payment verification fields" });
    return;
  }

  const { keySecret } = getRazorpayKeys();
  if (!keySecret) {
    res.status(503).json({ error: "Payment gateway not configured" });
    return;
  }

  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = createHmac("sha256", keySecret).update(body).digest("hex");

  if (expectedSignature !== razorpaySignature) {
    res.status(400).json({ error: "Invalid payment signature" });
    return;
  }

  await db
    .update(pdfPurchasesTable)
    .set({ razorpayPaymentId, status: "paid" })
    .where(and(eq(pdfPurchasesTable.userId, userId), eq(pdfPurchasesTable.noteId, noteId)));

  res.json({ success: true, noteId, message: "Payment verified. PDF unlocked." });
});

router.get("/payments/purchases/:userId", async (req, res): Promise<void> => {
  const { userId } = req.params;
  if (!userId) {
    res.status(400).json({ error: "userId is required" });
    return;
  }

  const purchases = await db
    .select()
    .from(pdfPurchasesTable)
    .where(and(eq(pdfPurchasesTable.userId, userId), eq(pdfPurchasesTable.status, "paid")));

  res.json(purchases.map(p => ({
    noteId: p.noteId,
    purchasedAt: p.createdAt.toISOString(),
    amount: p.amount,
  })));
});

router.post("/payments/subscribe", requireAuth, async (req, res): Promise<void> => {
  const authenticatedUserId = res.locals["userId"] as string;
  const { planId, userId, couponCode } = req.body as {
    planId?: string;
    userId?: string;
    couponCode?: string;
  };

  if (!planId || !userId) {
    res.status(400).json({ error: "planId and userId are required" });
    return;
  }

  if (userId !== authenticatedUserId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [plan] = await db.select().from(premiumPlansTable).where(eq(premiumPlansTable.id, planId));
  if (!plan) {
    res.status(404).json({ error: "Plan not found" });
    return;
  }

  let discountPercent = 0;
  let appliedCouponCode: string | null = null;

  if (couponCode) {
    const [coupon] = await db
      .select()
      .from(couponsTable)
      .where(eq(couponsTable.code, couponCode.toUpperCase().trim()));

    if (coupon && coupon.isActive && coupon.usedCount < coupon.maxUses) {
      const now = new Date();
      if (!coupon.expiresAt || coupon.expiresAt > now) {
        discountPercent = coupon.discountPercent;
        appliedCouponCode = coupon.code;
      }
    }
  }

  const originalAmountPaise = Math.round(plan.price * 100);
  const discountedAmountPaise = Math.round(originalAmountPaise * (1 - discountPercent / 100));
  const finalAmount = Math.max(discountedAmountPaise, 100);

  const { keyId, keySecret } = getRazorpayKeys();
  if (!keyId || !keySecret) {
    res.status(503).json({ error: "Payment gateway not configured. Please contact support." });
    return;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const RazorpayConstructor = require("razorpay") as typeof import("razorpay");
    // @ts-expect-error razorpay default export varies by version
    const Razorpay = RazorpayConstructor.default ?? RazorpayConstructor;
    const instance = new Razorpay({ key_id: keyId, key_secret: keySecret });

    const order = await instance.orders.create({
      amount: finalAmount,
      currency: "INR",
      receipt: `sub_${planId}_${Date.now()}`,
      notes: { planId, userId, planName: plan.name },
    });

    const subscriptionId = randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + plan.duration);

    await db.insert(subscriptionsTable).values({
      id: subscriptionId,
      userId,
      planId,
      planName: plan.name,
      amount: Math.round(finalAmount / 100),
      razorpayOrderId: String(order.id),
      couponCode: appliedCouponCode,
      discountPercent,
      status: "pending",
      expiresAt,
    });

    res.json({
      orderId: order.id,
      amount: finalAmount,
      currency: "INR",
      keyId,
      planId,
      subscriptionId,
      discountPercent,
      originalAmount: originalAmountPaise,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create subscription order");
    res.status(500).json({ error: "Failed to create subscription order" });
  }
});

router.post("/payments/verify-subscription", requireAuth, async (req, res): Promise<void> => {
  const authenticatedUserId = res.locals["userId"] as string;
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, subscriptionId, userId } = req.body as {
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    subscriptionId?: string;
    userId?: string;
  };

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !subscriptionId || !userId) {
    res.status(400).json({ error: "Missing required subscription verification fields" });
    return;
  }

  if (userId !== authenticatedUserId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const { keySecret } = getRazorpayKeys();
  if (!keySecret) {
    res.status(503).json({ error: "Payment gateway not configured" });
    return;
  }

  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = createHmac("sha256", keySecret).update(body).digest("hex");

  if (expectedSignature !== razorpaySignature) {
    res.status(400).json({ error: "Invalid payment signature" });
    return;
  }

  const [sub] = await db
    .select()
    .from(subscriptionsTable)
    .where(and(eq(subscriptionsTable.id, subscriptionId), eq(subscriptionsTable.userId, userId)));

  if (!sub) {
    res.status(404).json({ error: "Subscription record not found" });
    return;
  }

  // Verify the Razorpay order ID from the payment matches the one we stored
  if (sub.razorpayOrderId && sub.razorpayOrderId !== razorpayOrderId) {
    res.status(400).json({ error: "Payment order mismatch — subscription cannot be activated" });
    return;
  }

  // Only activate pending subscriptions to prevent double-activation
  if (sub.status !== "pending") {
    res.status(400).json({ error: "Subscription is already processed" });
    return;
  }

  await db
    .update(subscriptionsTable)
    .set({ razorpayPaymentId, status: "active" })
    .where(eq(subscriptionsTable.id, subscriptionId));

  const expiresAt = sub.expiresAt ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await db
    .update(usersTable)
    .set({
      isPremium: true,
      premiumPlan: sub.planName,
      premiumExpiry: expiresAt,
    })
    .where(eq(usersTable.id, userId));

  if (sub.couponCode) {
    await db
      .update(couponsTable)
      .set({ usedCount: sql`${couponsTable.usedCount} + 1` })
      .where(eq(couponsTable.code, sub.couponCode));
  }

  req.log.info({ userId, planName: sub.planName, expiresAt }, "Subscription activated");

  res.json({
    success: true,
    premiumExpiry: expiresAt.toISOString(),
    premiumPlan: sub.planName,
    message: `${sub.planName} activated successfully.`,
  });
});

router.post("/payments/validate-coupon", async (req, res): Promise<void> => {
  const { code } = req.body as { code?: string };

  if (!code) {
    res.status(400).json({ error: "code is required" });
    return;
  }

  const [coupon] = await db
    .select()
    .from(couponsTable)
    .where(eq(couponsTable.code, code.toUpperCase().trim()));

  if (!coupon) {
    res.json({ valid: false, discountPercent: 0, message: "Invalid coupon code" });
    return;
  }

  if (!coupon.isActive) {
    res.json({ valid: false, discountPercent: 0, message: "This coupon is no longer active" });
    return;
  }

  if (coupon.usedCount >= coupon.maxUses) {
    res.json({ valid: false, discountPercent: 0, message: "This coupon has reached its usage limit" });
    return;
  }

  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    res.json({ valid: false, discountPercent: 0, message: "This coupon has expired" });
    return;
  }

  res.json({
    valid: true,
    discountPercent: coupon.discountPercent,
    code: coupon.code,
    message: `${coupon.discountPercent}% discount applied`,
  });
});

router.post("/payments/activate-trial", requireAuth, async (req, res): Promise<void> => {
  const authenticatedUserId = res.locals["userId"] as string;
  const { userId } = req.body as { userId?: string };

  if (!userId) {
    res.status(400).json({ error: "userId is required" });
    return;
  }

  if (userId !== authenticatedUserId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (user.trialUsed) {
    res.status(400).json({ error: "Free trial has already been used for this account" });
    return;
  }

  if (user.isPremium && user.premiumExpiry && user.premiumExpiry > new Date()) {
    res.status(400).json({ error: "You already have an active premium subscription" });
    return;
  }

  const trialExpiry = new Date();
  trialExpiry.setDate(trialExpiry.getDate() + 7);

  await db
    .update(usersTable)
    .set({
      isPremium: true,
      premiumPlan: "Free Trial",
      premiumExpiry: trialExpiry,
      trialUsed: true,
    })
    .where(eq(usersTable.id, userId));

  req.log.info({ userId, trialExpiry }, "Free trial activated");

  res.json({
    success: true,
    premiumExpiry: trialExpiry.toISOString(),
    message: "7-day free trial activated. Enjoy Premium!",
  });
});

router.get("/payments/subscriptions/:userId", requireAuth, async (req, res): Promise<void> => {
  const authenticatedUserId = res.locals["userId"] as string;
  const userId = req.params["userId"] as string;

  if (userId !== authenticatedUserId) {
    const [authUser] = await db
      .select({ role: usersTable.role })
      .from(usersTable)
      .where(eq(usersTable.id, authenticatedUserId));
    if (!authUser || authUser.role !== "admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
  }

  const [subs, pdfPurchases] = await Promise.all([
    db.select().from(subscriptionsTable).where(eq(subscriptionsTable.userId, userId)),
    db.select().from(pdfPurchasesTable).where(eq(pdfPurchasesTable.userId, userId)),
  ]);

  const subItems = subs.map((s) => ({
    id: s.id,
    type: "subscription" as const,
    planId: s.planId,
    planName: s.planName,
    amount: s.amount,
    discountPercent: s.discountPercent,
    couponCode: s.couponCode ?? null,
    razorpayPaymentId: s.razorpayPaymentId ?? null,
    status: s.status,
    startsAt: s.startsAt.toISOString(),
    expiresAt: s.expiresAt ? s.expiresAt.toISOString() : null,
    createdAt: s.createdAt.toISOString(),
    noteId: null,
  }));

  const pdfItems = pdfPurchases.map((p) => ({
    id: p.id,
    type: "pdf" as const,
    planId: null,
    planName: "PDF Purchase",
    // pdfPurchases.amount is stored in paise; normalize to rupees for consistent UI rendering
    amount: Math.round(p.amount / 100),
    discountPercent: 0,
    couponCode: null,
    razorpayPaymentId: p.razorpayPaymentId ?? null,
    status: p.status,
    startsAt: p.createdAt.toISOString(),
    expiresAt: null,
    createdAt: p.createdAt.toISOString(),
    noteId: p.noteId,
  }));

  const combined = [...subItems, ...pdfItems].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  res.json(combined);
});

// Cancel subscription: expire the user's premium immediately
router.post("/payments/cancel-subscription", requireAuth, async (req, res): Promise<void> => {
  const authenticatedUserId = res.locals["userId"] as string;
  const { userId } = req.body as { userId?: string };

  if (!userId) {
    res.status(400).json({ error: "userId is required" });
    return;
  }

  if (userId !== authenticatedUserId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [user] = await db.select({ isPremium: usersTable.isPremium, premiumExpiry: usersTable.premiumExpiry })
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  if (!user || !user.isPremium) {
    res.status(400).json({ error: "No active subscription to cancel" });
    return;
  }

  await db
    .update(usersTable)
    .set({ isPremium: false, premiumExpiry: new Date() })
    .where(eq(usersTable.id, userId));

  await db
    .update(subscriptionsTable)
    .set({ status: "cancelled" })
    .where(and(eq(subscriptionsTable.userId, userId), eq(subscriptionsTable.status, "active")));

  req.log.info({ userId }, "Subscription cancelled");
  res.json({ success: true, message: "Subscription cancelled." });
});

export default router;
