import { Router, type IRouter } from "express";
import { eq, sql, desc, and, gte } from "drizzle-orm";
import { db, usersTable, leaderboardTable, rankSnapshotsTable } from "@workspace/db";
import { randomUUID } from "crypto";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

const ADMIN_EMAILS = ["admin@examai.com", "shatruhannishad745@gmail.com"];

async function buildUserProfile(userId: string) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) return null;

  const [lb] = await db.select().from(leaderboardTable).where(eq(leaderboardTable.userId, userId));

  const allUsers = await db
    .select({ userId: leaderboardTable.userId, xp: leaderboardTable.xp })
    .from(leaderboardTable)
    .orderBy(sql`${leaderboardTable.xp} desc`);

  const rankIndex = allUsers.findIndex((u) => u.userId === userId);
  const rank = rankIndex >= 0 ? rankIndex + 1 : allUsers.length + 1;

  const now = new Date();
  const isExpired = user.premiumExpiry ? user.premiumExpiry < now : false;
  const effectiveIsPremium = user.isPremium && !isExpired;

  return {
    uid: user.id,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL ?? null,
    role: user.role,
    isPremium: effectiveIsPremium,
    premiumPlan: user.premiumPlan ?? null,
    premiumExpiry: user.premiumExpiry ? user.premiumExpiry.toISOString() : null,
    trialUsed: user.trialUsed,
    xp: lb?.xp ?? 0,
    streak: lb?.streak ?? 0,
    rank,
    createdAt: user.createdAt.toISOString(),
  };
}

router.post("/users/sync", async (req, res): Promise<void> => {
  const { uid, email, displayName, photoURL } = req.body as {
    uid: string;
    email: string;
    displayName?: string | null;
    photoURL?: string | null;
  };

  if (!uid || !email) {
    res.status(400).json({ error: "uid and email are required" });
    return;
  }

  const role = ADMIN_EMAILS.includes(email) ? "admin" : "student";
  const name = displayName || email.split("@")[0];

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.id, uid));

  if (!existing) {
    await db.insert(usersTable).values({
      id: uid,
      email,
      displayName: name,
      photoURL: photoURL ?? null,
      role,
      isPremium: false,
    });

    const [lbExisting] = await db.select().from(leaderboardTable).where(eq(leaderboardTable.userId, uid));
    if (!lbExisting) {
      await db.insert(leaderboardTable).values({
        id: randomUUID(),
        userId: uid,
        displayName: name,
        photoURL: photoURL ?? null,
        xp: 0,
        testsAttempted: 0,
        accuracy: 0,
        streak: 0,
        isPremium: false,
      });
    }
  } else {
    await db
      .update(usersTable)
      .set({
        displayName: displayName || existing.displayName,
        photoURL: photoURL ?? existing.photoURL,
        lastLoginAt: new Date(),
      })
      .where(eq(usersTable.id, uid));
  }

  const profile = await buildUserProfile(uid);
  if (!profile) {
    res.status(500).json({ error: "Failed to build user profile" });
    return;
  }

  res.json(profile);
});

router.get("/users/:userId", async (req, res): Promise<void> => {
  const { userId } = req.params;
  const profile = await buildUserProfile(userId);
  if (!profile) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(profile);
});

router.get("/users/:userId/rank-history", requireAuth, async (req, res): Promise<void> => {
  const { userId } = req.params;

  const requestingUserId = res.locals["userId"] as string;
  if (userId !== requestingUserId) {
    res.status(403).json({ error: "You can only access your own rank history" });
    return;
  }

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 30);
  const cutoffDate = cutoff.toISOString().slice(0, 10);

  const snapshots = await db
    .select()
    .from(rankSnapshotsTable)
    .where(and(eq(rankSnapshotsTable.userId, userId), gte(rankSnapshotsTable.snapshotDate, cutoffDate)))
    .orderBy(desc(rankSnapshotsTable.snapshotDate))
    .limit(30);

  res.json(snapshots.reverse());
});

export default router;
