import { eq } from "drizzle-orm";
import { authRoute, ApiError, parseBody } from "@/lib/api";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { hashPassword, verifyPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { changePasswordSchema } from "@/lib/validators";

export const POST = authRoute("any", async ({ req, user }) => {
  await rateLimit(`change-password:${user.id}`, 10, 900);
  const { currentPassword, password } = await parseBody(req, changePasswordSchema);
  if (user.role === "super_admin" && password.length < 12) throw new ApiError(422, "Administrator passwords must use at least 12 characters.", { password: "Use at least 12 characters." });
  const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, user.id));
  if (!(await verifyPassword(currentPassword, row?.hash))) {
    throw new ApiError(422, "Please check the highlighted fields.", { currentPassword: "That is not your current password." });
  }
  const passwordHash = await hashPassword(password);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash }).where(eq(users.id, user.id));
    await tx.delete(sessions).where(eq(sessions.userId, user.id));
    await audit(user.id, "change_password", "user", user.id, {}, tx);
  });
  await createSession(user.id);
  return { message: "Password changed. Other devices have been signed out." };
});
