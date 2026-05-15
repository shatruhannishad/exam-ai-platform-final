import { eq, sql } from "drizzle-orm";
import { db, leaderboardTable, rankSnapshotsTable } from "@workspace/db";
import { randomUUID } from "crypto";

export async function snapshotUserRank(userId: string): Promise<void> {
  const [lbRow] = await db
    .select({ xp: leaderboardTable.xp })
    .from(leaderboardTable)
    .where(eq(leaderboardTable.userId, userId));

  if (!lbRow) return;

  const [rankRow] = await db
    .select({ rank: sql<number>`count(*)::int + 1` })
    .from(leaderboardTable)
    .where(sql`${leaderboardTable.xp} > ${lbRow.xp}`);

  const rank = rankRow?.rank ?? 1;
  const today = new Date().toISOString().slice(0, 10);

  await db
    .insert(rankSnapshotsTable)
    .values({
      id: randomUUID(),
      userId,
      rank,
      xp: lbRow.xp,
      snapshotDate: today,
    })
    .onConflictDoNothing();
}
