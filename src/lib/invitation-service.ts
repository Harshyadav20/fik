/**
 * Single-use invitations for the site owner and NGO managers. The caller supplies the
 * database, so the setup scripts, the API and the tests all run the same rules.
 *
 * An invitation never changes an existing password. If an account already uses the
 * invited address, its owner must log in with it before the invitation can be accepted.
 */
import { and, eq, gt, isNull } from "drizzle-orm";
import type { Database, Executor } from "../db";
import { auditLogs, invitations, ngoMemberships, ngos, profiles, users } from "../db/schema";
import { hashToken, newToken } from "./crypto";
import { hashPassword } from "./password";

export const NGO_INVITE_HOURS = 72;
export const OWNER_INVITE_HOURS = 24;

export type InvitationProblem = "missing" | "expired" | "used" | "revoked" | "ngo_inactive" | "login_required" | "wrong_account" | "details_required";

const MESSAGES: Record<InvitationProblem, string> = {
  missing: "This invitation link is not valid. Check that you opened the whole link.",
  expired: "This invitation has expired. Ask for a new one.",
  used: "This invitation has already been used. Sign in with your email and password.",
  revoked: "This invitation was cancelled. Ask for a new one if you still need access.",
  ngo_inactive: "This organisation is not active at the moment. Please contact EcoCare.",
  login_required: "An account already uses this email. Sign in to it, then open the link again.",
  wrong_account: "You are signed in with a different email from the one invited.",
  details_required: "Enter your name and choose a password.",
};

export class InvitationError extends Error {
  constructor(public problem: InvitationProblem) {
    super(MESSAGES[problem]);
  }
}
export const invitationMessage = (problem: InvitationProblem) => MESSAGES[problem];

const open = and(isNull(invitations.acceptedAt), isNull(invitations.revokedAt));

type Target = { purpose: "owner"; ngoId?: undefined } | { purpose: "ngo_manager"; ngoId: string };

/** Cancels any open invitation for the same address and role, then creates a fresh one. */
export async function issueInvitation(tx: Executor, input: Target & { email: string; createdById?: string | null; hours: number }) {
  await revokeOpenInvitations(tx, input);
  const token = newToken();
  const [row] = await tx.insert(invitations).values({
    purpose: input.purpose,
    ngoId: input.ngoId ?? null,
    email: input.email,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + input.hours * 3_600_000),
    createdById: input.createdById ?? null,
  }).returning({ id: invitations.id, expiresAt: invitations.expiresAt });
  await tx.insert(auditLogs).values({
    actorId: input.createdById ?? null, action: "invite", entity: input.purpose === "owner" ? "owner" : "ngo_membership", entityId: row.id,
    details: { email: input.email, ngoId: input.ngoId ?? null, expiresAt: row.expiresAt },
  });
  return { ...row, token };
}

export async function revokeOpenInvitations(tx: Executor, { purpose, ngoId, email }: Target & { email: string }) {
  return tx.update(invitations).set({ revokedAt: new Date() })
    .where(and(eq(invitations.purpose, purpose), eq(invitations.email, email), ngoId ? eq(invitations.ngoId, ngoId) : undefined, open))
    .returning({ id: invitations.id });
}

/** While the owner's setup link is waiting, nobody else may claim that address through public sign-up. */
export async function ownerInvitationWaiting(db: Executor, email: string) {
  const [row] = await db.select({ id: invitations.id }).from(invitations)
    .where(and(eq(invitations.purpose, "owner"), eq(invitations.email, email), open, gt(invitations.expiresAt, new Date()))).limit(1);
  return !!row;
}

type Found = { invitation: typeof invitations.$inferSelect; ngo: typeof ngos.$inferSelect | null };

function check(found: Found | undefined): Found {
  if (!found) throw new InvitationError("missing");
  const { invitation, ngo } = found;
  if (invitation.acceptedAt) throw new InvitationError("used");
  if (invitation.revokedAt) throw new InvitationError("revoked");
  if (invitation.expiresAt <= new Date()) throw new InvitationError("expired");
  if (invitation.purpose === "ngo_manager" && (!ngo || ngo.status === "inactive")) throw new InvitationError("ngo_inactive");
  return found;
}

const find = (tx: Executor, token: string) =>
  tx.select({ invitation: invitations, ngo: ngos }).from(invitations).leftJoin(ngos, eq(ngos.id, invitations.ngoId)).where(eq(invitations.tokenHash, hashToken(token)));

/** What the invitation page shows. Throws an InvitationError when the link cannot be used. */
export async function readInvitation(db: Executor, token: string) {
  const [found] = await find(db, token);
  const { invitation, ngo } = check(found);
  const [account] = await db.select({ id: users.id }).from(users).where(eq(users.email, invitation.email));
  return { purpose: invitation.purpose, email: invitation.email, expiresAt: invitation.expiresAt, ngoName: ngo?.name ?? null, accountExists: !!account };
}

/**
 * Uses the invitation up. `actor` is whoever is signed in. `details` are only used when
 * no account exists yet, and are ignored otherwise so a link can never reset a password.
 */
export async function acceptInvitation(db: Database, token: string, actor: { id: string; email: string } | null, details?: { name: string; password: string }) {
  const passwordHash = details ? await hashPassword(details.password) : null;
  return db.transaction(async (tx) => {
    // Two clicks on the same link wait here, so the second one sees it as used.
    const [found] = await find(tx, token).for("update", { of: invitations });
    const { invitation, ngo } = check(found);
    const { email, purpose } = invitation;

    let [account] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email));
    const created = !account;
    if (account) {
      if (!actor) throw new InvitationError("login_required");
      if (actor.id !== account.id) throw new InvitationError("wrong_account");
      if (purpose === "owner") await tx.update(users).set({ role: "super_admin" }).where(eq(users.id, account.id));
    } else {
      if (actor) throw new InvitationError("wrong_account");
      if (!details || !passwordHash) throw new InvitationError("details_required");
      [account] = await tx.insert(users)
        .values({ email, name: details.name, passwordHash, role: purpose === "owner" ? "super_admin" : "volunteer", lastLoginAt: new Date() })
        .onConflictDoNothing({ target: users.email }).returning({ id: users.id });
      if (!account) throw new InvitationError("login_required"); // someone registered it a moment ago
      await tx.insert(profiles).values({ userId: account.id });
    }

    if (ngo) {
      await tx.insert(ngoMemberships).values({ ngoId: ngo.id, userId: account.id })
        .onConflictDoUpdate({ target: [ngoMemberships.ngoId, ngoMemberships.userId], set: { isActive: true, updatedAt: new Date() } });
    }
    await tx.update(invitations).set({ acceptedAt: new Date(), acceptedById: account.id }).where(eq(invitations.id, invitation.id));
    await tx.insert(auditLogs).values({
      actorId: account.id, action: "accept_invite", entity: purpose === "owner" ? "owner" : "ngo_membership", entityId: invitation.id,
      details: { email, ngoId: ngo?.id ?? null, newAccount: created },
    });
    return { userId: account.id, created, redirectTo: purpose === "owner" ? "/admin" : ngo?.status === "active" ? `/ngo/${ngo.id}` : "/ngo" };
  });
}

/**
 * Makes one exact address a super admin: at once if it already has an account (its
 * password is left alone), otherwise through a single-use setup link.
 */
export async function authorizeOwner(db: Database, email: string, hours = OWNER_INVITE_HOURS) {
  return db.transaction(async (tx) => {
    const [account] = await tx.select({ id: users.id, role: users.role, isActive: users.isActive }).from(users).where(eq(users.email, email)).for("update");
    if (!account) return { status: "invited" as const, ...(await issueInvitation(tx, { purpose: "owner", email, hours })) };
    await revokeOpenInvitations(tx, { purpose: "owner", email });
    if (account.role === "super_admin" && account.isActive) return { status: "already" as const };
    await tx.update(users).set({ role: "super_admin", isActive: true }).where(eq(users.id, account.id));
    await tx.insert(auditLogs).values({ action: "promote_admin", entity: "user", entityId: account.id, details: { email, via: "owner_authorize" } });
    return { status: "promoted" as const };
  });
}
