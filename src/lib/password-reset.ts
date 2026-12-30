import "server-only";
import type { NextRequest } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { passwordResets } from "@/db/schema";
import { hashToken, newToken } from "./crypto";

export function siteUrl(req: NextRequest) {
  // In production the configured address wins, so a forged Host header cannot redirect reset links.
  const configured = process.env.NEXT_PUBLIC_SITE_URL || process.env.URL;
  if (configured) return configured.replace(/\/$/, "");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const local = /^(localhost|127\.|\[::1\])/.test(host ?? "");
  return `${req.headers.get("x-forwarded-proto") ?? (local ? "http" : "https")}://${host}`;
}

/** Creates a single-use link and invalidates any earlier unused ones. */
export async function createResetLink(req: NextRequest, userId: string, validHours: number) {
  const token = newToken();
  await db.transaction(async (tx) => {
    await tx
      .update(passwordResets)
      .set({ usedAt: new Date() })
      .where(and(eq(passwordResets.userId, userId), isNull(passwordResets.usedAt)));
    await tx.insert(passwordResets).values({
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + validHours * 3_600_000),
    });
  });
  return `${siteUrl(req)}/reset-password?token=${token}`;
}
