import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { invitations } from "@/db/schema";
import { authRoute, notFound, parseId } from "@/lib/api";
import { audit } from "@/lib/audit";

/** Cancels an invitation that has not been used yet. */
export const DELETE = authRoute<{ id: string; invitationId: string }>(["super_admin"], async ({ params, user }) => {
  const ngoId = parseId(params.id, "NGO"), id = parseId(params.invitationId, "Invitation");
  return db.transaction(async (tx) => {
    const [row] = await tx.update(invitations).set({ revokedAt: new Date() })
      .where(and(eq(invitations.id, id), eq(invitations.ngoId, ngoId), isNull(invitations.acceptedAt), isNull(invitations.revokedAt)))
      .returning({ email: invitations.email });
    if (!row) throw notFound("Open invitation");
    await audit(user.id, "revoke_invite", "ngo_membership", id, { ngoId, email: row.email }, tx);
    return { message: "Invitation cancelled. The link no longer works." };
  });
});
