import { eq } from "drizzle-orm";
import { publicRoute, ApiError, parseBody } from "@/lib/api";
import { db } from "@/db";
import { users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { ROLE_HOME } from "@/lib/constants";
import { verifyPassword } from "@/lib/password";
import { clearRateLimit, clientIp, rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { loginSchema } from "@/lib/validators";
import { canUseLoginPortal } from "@/lib/portal-access";
import { portalLanding } from "@/lib/login-portal";

export const POST = publicRoute(async ({ req }) => {
  const ip = clientIp(req);
  await rateLimit(`login:${ip}`, 40, 900);
  const { email, password, portal } = await parseBody(req, loginSchema);
  const pairKey = `login:${ip}:${email}`;
  await rateLimit(pairKey, 8, 900);
  await rateLimit(`login:${email}`, 40, 3600);

  const [user] = await db.select().from(users).where(eq(users.email, email));
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!user || !valid) throw new ApiError(401, "The email or password is incorrect.");
  if (!user.isActive) throw new ApiError(403, "This account has been deactivated. Please contact us.");
  // Authenticate the password first, then check the exact portal's server-side access.
  // All portals share the same email/IP rate limits; changing entry points cannot bypass limits.
  if (!await canUseLoginPortal(db, user, portal)) throw new ApiError(403,
    portal === "standard" ? "This account uses the private administrator sign-in provided by EcoCare." :
      "This account does not have access to this sign-in portal. Please contact EcoCare.");

  await Promise.all([
    clearRateLimit(pairKey),
    db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id)),
    createSession(user.id),
    user.role === "volunteer" ? null : audit(user.id, "login", "user", user.id),
  ]);
  return {
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    redirectTo: portalLanding(portal, ROLE_HOME[user.role]),
  };
});
