import "server-only";
import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import type { Transaction } from "@/db";
import { ngoMemberships, users } from "@/db/schema";
import { ApiError, notFound } from "./api";
import { audit, notify } from "./audit";
import { NGO_INVITE_HOURS, issueInvitation, revokeOpenInvitations } from "./invitation-service";
import type { Ngo } from "./ngo";
import { siteUrl } from "./password-reset";

/**
 * Gives one exact email address access to one NGO. An existing account gets it now and
 * keeps its password. Otherwise the result carries a single-use link for the admin to pass on.
 */
export async function grantNgoAccess(tx: Transaction, req: NextRequest, adminId: string, ngo: Ngo, email: string): Promise<{ message: string; link?: string }> {
  const [account] = await tx.select({ id: users.id, isActive: users.isActive }).from(users).where(eq(users.email, email));
  if (!account) {
    const { token } = await issueInvitation(tx, { purpose: "ngo_manager", ngoId: ngo.id, email, createdById: adminId, hours: NGO_INVITE_HOURS });
    return {
      link: `${siteUrl(req)}/invitation?token=${token}`,
      message: `${email} has no account yet. Send them this link privately: it works once, for this email only, and expires in 3 days. It is not emailed and will not be shown again.`,
    };
  }
  if (!account.isActive) throw new ApiError(409, "This account is deactivated. Reactivate it under Users first.", { email: "Deactivated account." });
  const [membership] = await tx.insert(ngoMemberships).values({ ngoId: ngo.id, userId: account.id })
    .onConflictDoUpdate({ target: [ngoMemberships.ngoId, ngoMemberships.userId], set: { isActive: true, updatedAt: new Date() } }).returning();
  await revokeOpenInvitations(tx, { purpose: "ngo_manager", ngoId: ngo.id, email });
  await audit(adminId, "grant", "ngo_membership", membership.id, { ngoId: ngo.id, memberId: account.id }, tx);
  await notify(account.id, { title: `You can now manage ${ngo.name}`, body: ngo.status === "active" ? "Open the NGO workspace to add campaigns." : "The workspace opens once the organisation is approved.", link: "/ngo" }, tx);
  return { message: "Manager access granted. Their password is unchanged." };
}

export async function revokeNgoAccess(tx: Transaction, adminId: string, ngo: Ngo, email: string) {
  const [account] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email));
  const cancelled = await revokeOpenInvitations(tx, { purpose: "ngo_manager", ngoId: ngo.id, email });
  const [membership] = account
    ? await tx.update(ngoMemberships).set({ isActive: false }).where(and(eq(ngoMemberships.ngoId, ngo.id), eq(ngoMemberships.userId, account.id))).returning()
    : [];
  if (!membership && cancelled.length === 0) throw notFound("Membership");
  await audit(adminId, "revoke", "ngo_membership", membership?.id ?? cancelled[0].id, { ngoId: ngo.id, email }, tx);
  return { message: "Manager access revoked." };
}
