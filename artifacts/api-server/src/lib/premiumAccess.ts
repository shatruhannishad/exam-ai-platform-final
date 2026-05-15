import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

/**
 * Check whether a userId holds an active premium subscription.
 * Returns true if the user's isPremium flag is set and premiumExpiry is in the future.
 * Returns false for any unknown userId or expired subscription.
 */
export async function checkUserPremium(userId: string): Promise<boolean> {
  const [user] = await db
    .select({ isPremium: usersTable.isPremium, premiumExpiry: usersTable.premiumExpiry })
    .from(usersTable)
    .where(eq(usersTable.id, userId));
  return !!(user?.isPremium && user.premiumExpiry && user.premiumExpiry > new Date());
}
