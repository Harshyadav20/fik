import { publicRoute, ApiError, parseBody } from "@/lib/api";
import { db } from "@/db";
import { profiles, users } from "@/db/schema";
import { ownerInvitationWaiting } from "@/lib/invitation-service";
import { hashPassword } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { registerSchema } from "@/lib/validators";

/** Public sign-up. The role is never read from the request: every new account is a volunteer. */
export const POST = publicRoute(async ({ req }) => {
  await rateLimit(`register:${clientIp(req)}`, 10, 3600);
  const input = await parseBody(req, registerSchema);
  if (await ownerInvitationWaiting(db, input.email)) {
    throw new ApiError(409, "This email has a setup link waiting. Open that link to finish.", { email: "Use the setup link you were given." });
  }
  const passwordHash = await hashPassword(input.password);

  const user = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(users)
      .values({ name: input.name, email: input.email, passwordHash, role: "volunteer", lastLoginAt: new Date() })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id, name: users.name, email: users.email, role: users.role });
    if (!created) {
      throw new ApiError(409, "An account with this email already exists. Try signing in.", {
        email: "This email is already registered.",
      });
    }
    await tx.insert(profiles).values({ userId: created.id, phone: input.phone, city: input.city });
    return created;
  });

  await createSession(user.id);
  return Response.json({ user, message: "Your account is ready." }, { status: 201 });
});
