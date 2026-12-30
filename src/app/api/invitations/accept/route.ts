import { ApiError, parseBody, publicRoute } from "@/lib/api";
import { db } from "@/db";
import { InvitationError, acceptInvitation, type InvitationProblem } from "@/lib/invitation-service";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { acceptInvitationSchema } from "@/lib/validators";

const STATUS: Record<InvitationProblem, number> = {
  missing: 404, expired: 410, used: 410, revoked: 410, ngo_inactive: 409, login_required: 409, wrong_account: 409, details_required: 422,
};

/** The role and organisation come from the stored invitation, never from the request. */
export const POST = publicRoute(async ({ req, user }) => {
  await rateLimit(`invitation:${clientIp(req)}`, 20, 900);
  const { token, name, password } = await parseBody(req, acceptInvitationSchema);
  try {
    const result = await acceptInvitation(db, token, user, name && password ? { name, password } : undefined);
    if (result.created) await createSession(result.userId);
    return { redirectTo: result.redirectTo, message: "You are all set." };
  } catch (err) {
    if (err instanceof InvitationError) throw new ApiError(STATUS[err.problem], err.message);
    throw err;
  }
});
