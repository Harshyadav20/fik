import { and, eq, gt, isNull } from "drizzle-orm";
import { publicRoute, ApiError, parseBody } from "@/lib/api";
import { db } from "@/db";
import { passwordResets, sessions, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { hashToken } from "@/lib/crypto";
import { hashPassword } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { resetSchema } from "@/lib/validators";

export const POST = publicRoute(async ({ req }) => {
  await rateLimit(`reset:${clientIp(req)}`, 15, 900);
  const { token, password } = await parseBody(req, resetSchema);
  const passwordHash = await hashPassword(password);

  const role = await db.transaction(async (tx) => {
    // Marking it used and checking it is unused happen in one statement, so a link works only once.
    const [reset] = await tx
      .update(passwordResets)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(passwordResets.tokenHash, hashToken(token)),
          isNull(passwordResets.usedAt),
          gt(passwordResets.expiresAt, new Date()),
        ),
      )
      .returning();
    if (!reset) throw new ApiError(400, "This link has expired or was already used. Please request a new one.");
    const [user] = await tx.select({ role: users.role, isActive: users.isActive }).from(users).where(eq(users.id, reset.userId)).limit(1);
    if (!user?.isActive) throw new ApiError(400, "This link is not available. Please contact EcoCare.");
    if (user.role === "super_admin" && password.length < 12) throw new ApiError(422, "Administrator passwords must use at least 12 characters.", { password: "Use at least 12 characters." });
    await tx.update(users).set({ passwordHash }).where(eq(users.id, reset.userId));
    await tx.delete(sessions).where(eq(sessions.userId, reset.userId));
    await audit(reset.userId, "password_reset", "user", reset.userId, {}, tx);
    return user.role;
  });
  return { message: "Your password has been changed. You can sign in now.", redirectTo: role === "super_admin" ? "/admin/login" : "/login" };
});
