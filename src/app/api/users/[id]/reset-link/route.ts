import { eq } from "drizzle-orm";
import { authRoute, ApiError, notFound, parseId } from "@/lib/api";
import { db } from "@/db";
import { users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { createResetLink } from "@/lib/password-reset";

/** For people who cannot receive the reset email. Admin accounts are excluded and every use is logged. */
export const POST = authRoute<{ id: string }>(["super_admin"], async ({ req, params, user }) => {
  const id = parseId(params.id, "User");
  const [target] = await db.select().from(users).where(eq(users.id, id));
  if (!target) throw notFound("User");
  if (target.role === "super_admin") throw new ApiError(409, "Admins must reset their password by email.");
  const link = await createResetLink(req, id, 24);
  await audit(user.id, "create_reset_link", "user", id, { email: target.email });
  return { link, message: "Send this link to them. It works once and expires in 24 hours." };
});
