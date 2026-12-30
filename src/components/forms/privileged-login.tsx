import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { getCurrentUser } from "@/lib/session";
import { ROLE_HOME } from "@/lib/constants";
import { canUseLoginPortal } from "@/lib/portal-access";
import { portalLanding, portalLoginPath, portalNext, type LoginPortal } from "@/lib/login-portal";
import { firebaseGoogleConfig } from "@/lib/firebase-google";
import { googleErrorMessage } from "@/lib/google-flow";
import { ApiForm } from "./api-form";
import { ActionButton } from "./action-button";
import { Field, PasswordField } from "./fields";
import { GoogleSignIn } from "./google-button";

export type PrivateLoginParams = { next?: string | string[]; googleError?: string | string[] };

export async function PrivilegedLogin({ portal, params }: { portal: Exclude<LoginPortal, "standard">; params: PrivateLoginParams }) {
  const admin = portal === "admin";
  const next = portalNext(portal, params.next) ?? (params.googleError === "existing_account" ? "/google-link" : undefined);
  const user = await getCurrentUser();
  const path = portalLoginPath(portal);
  if (user && await canUseLoginPortal(db, user, portal)) redirect(portalLanding(portal, ROLE_HOME[user.role], next));
  const error = googleErrorMessage(params.googleError);
  const enabled = Boolean(firebaseGoogleConfig());
  return (
    <>
      <p className="mb-3 font-semibold uppercase tracking-widest text-brand text-xs">EcoCare Mission / Private portal</p>
      <h1 className="text-3xl tracking-tight sm:text-4xl">{admin ? "Administrator sign in" : "Sign in to your NGO workspace"}</h1>
      <p className="mb-7 mt-3 text-muted">{admin ? "Manage EcoCare Mission through your authorised administrator account." : "Publish campaigns, share updates and request certificates for your organisation."}</p>
      {user ? (
        <div className="space-y-4 rounded-xl border border-line bg-tint p-5">
          <p role="alert">You are signed in, but this account does not have access to the requested portal.</p>
          <ActionButton url="/api/auth/logout" method="POST" hard redirectTo={path} variant="primary">Sign out and switch account</ActionButton>
          <Link className="link block" href={ROLE_HOME[user.role]}>Back to your dashboard</Link>
        </div>
      ) : (
        <>
          {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <GoogleSignIn portal={portal} enabled={enabled} next={next} />
          <ApiForm action="/api/auth/login" extra={{ portal }} submitLabel="Sign in" redirectTo={next} hard startsSession footer={<Link className="link" href={`/forgot-password?portal=${portal}`}>Forgot password?</Link>}>
            <Field label={admin ? "Administrator email" : "Work email"} name="email" type="email" autoComplete="email" required hint="Use the email address EcoCare authorised." />
            <PasswordField label="Password" name="password" autoComplete="current-password" required />
          </ApiForm>
          {enabled && <p className="mt-4 text-sm text-muted">Already use a password? <Link className="link" href={`${path}?next=%2Fgoogle-link`}>Sign in to connect your Google account</Link>.</p>}
        </>
      )}
      <div className="mt-9 space-y-3 border-t border-line pt-5 text-muted">
        <p>First time here? Use the private invitation supplied by EcoCare to set up your account.</p>
        {!admin && <p>Not an approved partner? <Link className="link" href="/contact">Request NGO access</Link>.</p>}
      </div>
    </>
  );
}
