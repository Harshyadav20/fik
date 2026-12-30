import "server-only";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/db";
import { sessions, users, type Role } from "@/db/schema";
import { hashToken, newToken } from "./crypto";

const COOKIE = "ecocare_session";
const MAX_AGE = 60 * 60 * 24 * 7;

export type SessionUser = { id: string; name: string; email: string; role: Role };

function cookieOptions() {
  // Lax is right everywhere except previews that embed the site in another site's iframe.
  const embedded = process.env.SESSION_COOKIE_SAMESITE === "none";
  return {
    httpOnly: true,
    path: "/",
    secure: embedded || process.env.NODE_ENV === "production",
    sameSite: embedded ? ("none" as const) : ("lax" as const),
    ...(embedded ? { partitioned: true } : {}),
  };
}

export async function createSession(userId: string) {
  const token = newToken();
  await db.delete(sessions).where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date())));
  await db.insert(sessions).values({
    tokenHash: hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + MAX_AGE * 1000),
  });
  (await cookies()).set(COOKIE, token, { ...cookieOptions(), maxAge: MAX_AGE });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  jar.set(COOKIE, "", { ...cookieOptions(), maxAge: 0 });
}

/**
 * The signed-in user, read from the database on every request so that role changes
 * and deactivations take effect immediately.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [user] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date()), eq(users.isActive, true)))
    .limit(1);
  return user ?? null;
});
