/** Server-side account operations. A caller must supply its trusted database connection.
 * This contains no OAuth network calls so the identity policy can be tested against an isolated DB.
 */
import { eq } from "drizzle-orm";
import type { Database } from "../db";
import { auditLogs, googleOAuthIdentities, profiles, users } from "../db/schema";
import { newToken } from "./crypto";
import { ownerInvitationWaiting } from "./invitation-service";
import { hashPassword } from "./password";
import { GoogleAuthError, type GoogleIdentity } from "./google-flow";
import type { SessionUser } from "./session";
import type { LoginPortal } from "./login-portal";
import { canUseLoginPortal } from "./portal-access";

const accountFields = { id: users.id, name: users.name, email: users.email, role: users.role, isActive: users.isActive };

/** A verified, stable Google subject is always the lookup key. Never link by email alone. */
export async function signInGoogleAccount(db: Database, identity: GoogleIdentity, portal?: LoginPortal): Promise<SessionUser> {
  const user = await db.transaction(async (tx) => {
    const lookup = async () => {
      const [linked] = await tx.select(accountFields).from(googleOAuthIdentities)
        .innerJoin(users, eq(users.id, googleOAuthIdentities.userId))
        .where(eq(googleOAuthIdentities.subject, identity.subject)).limit(1);
      return linked;
    };
    const linked = await lookup();
    if (linked) return linked;

    // Do not grant an existing role merely because Google returned a matching email.
    // Existing users explicitly link Google from a signed-in EcoCare account.
    const [existing] = await tx.select({ id: users.id }).from(users).where(eq(users.email, identity.email)).limit(1);
    if (existing) {
      const concurrent = await lookup(); // an earlier request may have committed between these reads
      if (concurrent) return concurrent;
      throw new GoogleAuthError("existing_account");
    }

    if (portal && portal !== "standard") throw new GoogleAuthError("portal_forbidden");

    // The same rule as email sign-up: a waiting owner invitation decides how this address gets its account.
    if (await ownerInvitationWaiting(tx, identity.email)) throw new GoogleAuthError("invitation_waiting");

    // OAuth-only accounts have a random, unguessable password. Password reset remains possible.
    const passwordHash = await hashPassword(newToken());
    const [created] = await tx.insert(users).values({
      email: identity.email, name: identity.name, passwordHash, role: "volunteer", lastLoginAt: new Date(),
    }).onConflictDoNothing({ target: users.email }).returning(accountFields);
    if (!created) {
      const concurrent = await lookup(); // another request may have just created this same Google user
      if (concurrent) return concurrent;
      throw new GoogleAuthError("existing_account");
    }
    const [association] = await tx.insert(googleOAuthIdentities)
      .values({ subject: identity.subject, userId: created.id })
      .onConflictDoNothing().returning({ subject: googleOAuthIdentities.subject });
    if (!association) throw new GoogleAuthError("linked_elsewhere"); // rollback orphaned new user
    await tx.insert(profiles).values({ userId: created.id });
    await tx.insert(auditLogs).values({ actorId: created.id, action: "register_google", entity: "user", entityId: created.id, details: {} });
    return created;
  });
  if (!user.isActive) throw new GoogleAuthError("inactive");
  if (portal && !await canUseLoginPortal(db, user, portal)) throw new GoogleAuthError("portal_forbidden");
  await Promise.all([
    db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id)),
    db.insert(auditLogs).values({ actorId: user.id, action: "login_google", entity: "user", entityId: user.id, details: {} }),
  ]);
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function isGoogleIdentityLinked(db: Database, userId: string): Promise<boolean> {
  const [identity] = await db.select({ subject: googleOAuthIdentities.subject })
    .from(googleOAuthIdentities).where(eq(googleOAuthIdentities.userId, userId)).limit(1);
  return Boolean(identity);
}

/** Explicit link requires the current live session and the same verified email. */
export async function linkGoogleIdentity(db: Database, user: SessionUser, identity: GoogleIdentity) {
  if (identity.email !== user.email.trim().toLowerCase()) throw new GoogleAuthError("different_account");
  await db.transaction(async (tx) => {
    const [active] = await tx.select({ isActive: users.isActive, email: users.email })
      .from(users).where(eq(users.id, user.id)).limit(1);
    if (!active?.isActive) throw new GoogleAuthError("inactive");
    if (identity.email !== active.email) throw new GoogleAuthError("different_account");
    const [linked] = await tx.insert(googleOAuthIdentities).values({ subject: identity.subject, userId: user.id })
      .onConflictDoNothing().returning({ subject: googleOAuthIdentities.subject });
    if (!linked) {
      const [original] = await tx.select({ userId: googleOAuthIdentities.userId }).from(googleOAuthIdentities)
        .where(eq(googleOAuthIdentities.subject, identity.subject)).limit(1);
      if (original?.userId !== user.id) throw new GoogleAuthError("linked_elsewhere");
      return;
    }
    await tx.insert(auditLogs).values({ actorId: user.id, action: "link_google", entity: "user", entityId: user.id, details: {} });
  });
}
