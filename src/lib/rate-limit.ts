import "server-only";
import { eq, lt, sql } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import { ApiError } from "./api";

/** Netlify sets the first header itself, so visitors cannot forge it there. */
export function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-nf-client-connection-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "unknown"
  );
}

/**
 * Counts an attempt and throws once `max` is passed within the window. Stored in
 * PostgreSQL because serverless instances do not share memory.
 */
export async function rateLimit(key: string, max: number, windowSeconds: number) {
  const fresh = sql`now() + make_interval(secs => ${windowSeconds})`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt: fresh })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} < now() then ${fresh} else ${rateLimits.resetAt} end`,
      },
    })
    .returning();
  if (Math.random() < 0.01) await db.delete(rateLimits).where(lt(rateLimits.resetAt, new Date()));
  if (row.count > max) {
    const minutes = Math.max(1, Math.ceil((row.resetAt.getTime() - Date.now()) / 60_000));
    throw new ApiError(429, `Too many attempts. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`);
  }
}

export const clearRateLimit = (key: string) => db.delete(rateLimits).where(eq(rateLimits.key, key));
