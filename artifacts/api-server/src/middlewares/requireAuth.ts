import { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

export function extractUserId(req: Request): string | null {
  const xUserId = req.headers["x-user-id"];
  if (typeof xUserId === "string" && xUserId.trim()) return xUserId.trim();
  const auth = req.headers["authorization"];
  if (auth?.startsWith("Bearer ") && auth.length > 7) return auth.slice(7).trim();
  return null;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const userId = extractUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  res.locals["userId"] = userId;
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const userId = extractUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  try {
    const [user] = await db
      .select({ role: usersTable.role })
      .from(usersTable)
      .where(eq(usersTable.id, userId));

    if (!user || user.role !== "admin") {
      res.status(403).json({ error: "Admin access required" });
      return;
    }
    res.locals["userId"] = userId;
    next();
  } catch {
    res.status(500).json({ error: "Authorization check failed" });
  }
}
