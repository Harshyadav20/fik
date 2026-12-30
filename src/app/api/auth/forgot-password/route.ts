import { and, eq } from "drizzle-orm";
import { after } from "next/server";
import { publicRoute, parseBody } from "@/lib/api";
import { db } from "@/db";
import { users } from "@/db/schema";
import { sendPasswordReset } from "@/lib/email";
import { createResetLink } from "@/lib/password-reset";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { forgotSchema } from "@/lib/validators";

/** Always gives the same answer, and does the work after responding, so it does not reveal who has an account. */
export const POST = publicRoute(async ({ req }) => {
  await rateLimit(`forgot:${clientIp(req)}`, 10, 3600);
  const { email } = await parseBody(req, forgotSchema);
  await rateLimit(`forgot:${email}`, 4, 3600);

  after(async () => {
    const [user] = await db.select().from(users).where(and(eq(users.email, email), eq(users.isActive, true)));
    if (user) await sendPasswordReset(user.email, user.name, await createResetLink(req, user.id, 1));
  });
  return { message: "If that email has an account, a reset link is on its way. It expires in one hour." };
});
