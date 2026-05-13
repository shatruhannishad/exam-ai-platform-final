import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, notesTable, pdfPurchasesTable } from "@workspace/db";
import { randomUUID, createHmac } from "crypto";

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

export default router;
