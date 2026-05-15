import { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { createRemoteJWKSet, jwtVerify } from "jose";

const FIREBASE_PROJECT_ID =
  process.env["FIREBASE_PROJECT_ID"] ?? process.env["VITE_FIREBASE_PROJECT_ID"];

// Firebase public key set — jose caches the response and revalidates per Cache-Control
const FIREBASE_JWKS = FIREBASE_PROJECT_ID
  ? createRemoteJWKSet(
      new URL(
        "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
      )
    )
  : null;

/**
 * Verify a Firebase ID token and return the UID.
 * Returns null if verification fails (invalid signature, expired, wrong audience, etc.).
 */
async function verifyFirebaseIdToken(token: string): Promise<string | null> {
  if (!FIREBASE_JWKS || !FIREBASE_PROJECT_ID) return null;
  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });
    return typeof payload["sub"] === "string" ? payload["sub"] : null;
  } catch {
    return null;
  }
}

/**
 * Resolve the caller's user ID from the request.
 *
 * Priority:
 * 1. `Authorization: Bearer <firebase-id-token>` — verified against Firebase public keys.
 * 2. `Authorization: Bearer <uid>` — accepted as raw UID in non-production environments
 *    (Firebase-agnostic dev / test mode — see replit.md architecture decisions).
 * 3. `x-user-id` header — accepted as raw UID in non-production environments only.
 * 4. `userId` query parameter — accepted as raw UID in non-production environments only.
 *    Allows callers to identify themselves without setting headers (e.g. direct API calls).
 *
 * In production, only verified Firebase ID tokens are accepted.
 */
async function resolveUserId(req: Request): Promise<string | null> {
  const isProduction = process.env["NODE_ENV"] === "production";

  const authHeader = req.headers["authorization"];
  if (authHeader?.startsWith("Bearer ") && authHeader.length > 7) {
    const token = authHeader.slice(7).trim();
    const verified = await verifyFirebaseIdToken(token);
    if (verified) return verified;
    // In development: accept raw UID as a convenience fallback
    if (!isProduction) return token;
    return null;
  }

  // x-user-id header and userId query param are development-only conveniences
  if (!isProduction) {
    const xUserId = req.headers["x-user-id"];
    if (typeof xUserId === "string" && xUserId.trim()) return xUserId.trim();

    const qUserId = req.query["userId"];
    if (typeof qUserId === "string" && qUserId.trim()) return qUserId.trim();
  }

  return null;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const userId = await resolveUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  res.locals["userId"] = userId;
  next();
}

/**
 * Optional auth: if a valid credential is present, sets res.locals.userId.
 * Does NOT reject unauthenticated requests — callers must check res.locals.userId themselves.
 * Use for endpoints that have public and premium code paths (e.g. GET /notes).
 */
export async function optionalAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const userId = await resolveUserId(req);
  if (userId) res.locals["userId"] = userId;
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const userId = await resolveUserId(req);
  if (!userId) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  try {
    const [user] = await db
      .select({ role: usersTable.role, adminRole: usersTable.adminRole, isBanned: usersTable.isBanned })
      .from(usersTable)
      .where(eq(usersTable.id, userId));

    if (!user || user.role !== "admin") {
      res.status(403).json({ error: "Admin access required" });
      return;
    }
    if (user.isBanned) {
      res.status(403).json({ error: "Account is suspended" });
      return;
    }
    res.locals["userId"] = userId;
    res.locals["adminRole"] = user.adminRole ?? null;
    next();
  } catch {
    res.status(500).json({ error: "Authorization check failed" });
  }
}

/**
 * Require super_admin role (or base admin with no specific role restriction).
 * Used for destructive admin actions: ban users, change premium, manage coupons.
 */
export async function requireSuperAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const userId = await resolveUserId(req);
  if (!userId) {
    res.status(403).json({ error: "Super admin access required" });
    return;
  }
  try {
    const [user] = await db
      .select({ role: usersTable.role, adminRole: usersTable.adminRole, isBanned: usersTable.isBanned })
      .from(usersTable)
      .where(eq(usersTable.id, userId));

    if (!user || user.role !== "admin") {
      res.status(403).json({ error: "Super admin access required" });
      return;
    }
    if (user.isBanned) {
      res.status(403).json({ error: "Account is suspended" });
      return;
    }
    // Only super_admin or unspecified role (legacy admins) may proceed
    if (user.adminRole !== null && user.adminRole !== "super_admin") {
      res.status(403).json({ error: "Super admin role required for this action" });
      return;
    }
    res.locals["userId"] = userId;
    res.locals["adminRole"] = user.adminRole ?? "super_admin";
    next();
  } catch {
    res.status(500).json({ error: "Authorization check failed" });
  }
}

/**
 * Middleware factory — restrict a route to one or more admin roles.
 * Admins with no adminRole (legacy/base admins) are treated as super_admin.
 */
export function requireAdminRole(...roles: string[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const userId = await resolveUserId(req);
    if (!userId) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }
    try {
      const [user] = await db
        .select({ role: usersTable.role, adminRole: usersTable.adminRole, isBanned: usersTable.isBanned })
        .from(usersTable)
        .where(eq(usersTable.id, userId));

      if (!user || user.role !== "admin") {
        res.status(403).json({ error: "Admin access required" });
        return;
      }
      if (user.isBanned) {
        res.status(403).json({ error: "Account is suspended" });
        return;
      }
      const effective = user.adminRole ?? "super_admin";
      if (!roles.includes(effective)) {
        res.status(403).json({ error: `One of these roles required: ${roles.join(", ")}` });
        return;
      }
      res.locals["userId"] = userId;
      res.locals["adminRole"] = effective;
      next();
    } catch {
      res.status(500).json({ error: "Authorization check failed" });
    }
  };
}
