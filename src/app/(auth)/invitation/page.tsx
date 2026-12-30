import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/forms/action-button";
import { ApiForm } from "@/components/forms/api-form";
import { Field, PasswordField } from "@/components/forms/fields";
import { buttonClass } from "@/components/ui";
import { db } from "@/db";
import { InvitationError, invitationMessage, readInvitation } from "@/lib/invitation-service";
import { getCurrentUser } from "@/lib/session";
import { formatDateTime } from "@/lib/time";

/** The address holds a one-time token, so it is never sent on to other sites or indexed. */
export const metadata: Metadata = { title: "Accept your invitation", referrer: "no-referrer", robots: { index: false } };

async function load(token: string) {
  try {
    return { invitation: await readInvitation(db, token) };
  } catch (err) {
    if (err instanceof InvitationError) return { problem: err.problem };
    throw err;
  }
}

export default async function InvitationPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const raw = (await searchParams).token;
  const token = typeof raw === "string" && /^[\w-]{20,100}$/.test(raw) ? raw : "";
  const [{ invitation, problem }, user] = await Promise.all([token ? load(token) : { invitation: undefined, problem: "missing" as const }, getCurrentUser()]);

  if (!invitation) {
    return (
      <>
        <h1 className="text-3xl tracking-tight sm:text-4xl">We could not open this invitation</h1>
        <p className="mb-7 mt-4 text-lg text-muted">{invitationMessage(problem ?? "missing")}</p>
        <div className="flex flex-wrap gap-3"><Link href="/login" className={buttonClass("primary")}>Sign in</Link><Link href="/contact" className={buttonClass("secondary")}>Contact EcoCare</Link></div>
      </>
    );
  }

  const here = `/invitation?token=${token}`;
  const owner = invitation.purpose === "owner";
  const rightAccount = user?.email === invitation.email;
  return (
    <>
      <h1 className="break-words text-3xl tracking-tight sm:text-4xl">{owner ? "Set up the owner account" : `Manage ${invitation.ngoName}`}</h1>
      <p className="mt-4 text-lg text-muted">
        {owner ? "Accept this invitation to manage EcoCare Mission as super admin." : "Accept this invitation to publish campaigns, post updates and request certificates for this organisation."}
      </p>
      <dl className="my-7 divide-y divide-line border-y border-line">
        <div className="flex flex-wrap justify-between gap-x-4 py-3"><dt className="text-muted">Invited email</dt><dd className="break-all font-medium">{invitation.email}</dd></div>
        <div className="flex flex-wrap justify-between gap-x-4 py-3"><dt className="text-muted">Link expires</dt><dd className="font-medium">{formatDateTime(invitation.expiresAt)}</dd></div>
      </dl>

      {user && !rightAccount ? (
        <>
          <p className="mb-5">You are signed in as <b className="break-all">{user.email}</b>. Sign out first, then continue with the invited email.</p>
          <ActionButton url="/api/auth/logout" method="POST" hard redirectTo={here} variant="primary" size="md">Sign out and continue</ActionButton>
        </>
      ) : invitation.accountExists && !user ? (
        <>
          <p className="mb-5">An account already uses this email. Sign in to accept. Your password stays the same.</p>
          <Link href={`/login?next=${encodeURIComponent(here)}`} className={buttonClass("primary")}>Sign in to accept</Link>
        </>
      ) : invitation.accountExists ? (
        <ApiForm action="/api/invitations/accept" extra={{ token }} submitLabel="Accept invitation" hard><p>You are signed in with the invited email. Your password stays the same.</p></ApiForm>
      ) : (
        <ApiForm action="/api/invitations/accept" extra={{ token }} submitLabel="Create account" hard startsSession>
          <Field label="Your name" name="name" autoComplete="name" required minLength={2} maxLength={100} />
          <PasswordField label="Choose a password" name="password" autoComplete="new-password" required minLength={12} hint="At least 12 characters, with a letter and a number." />
        </ApiForm>
      )}
    </>
  );
}
