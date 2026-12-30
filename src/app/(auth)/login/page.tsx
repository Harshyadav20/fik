import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApiForm } from "@/components/forms/api-form";
import { Field, PasswordField } from "@/components/forms/fields";
import { ROLE_HOME } from "@/lib/constants";
import { portalNext } from "@/lib/login-portal";
import { getCurrentUser } from "@/lib/session";
import { firebaseGoogleConfig } from "@/lib/firebase-google";
import { googleErrorMessage } from "@/lib/google-flow";
import { GoogleSignIn } from "@/components/forms/google-button";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; googleError?: string }> }) {
  const params = await searchParams;
  const googleError = googleErrorMessage(params.googleError);
  const next = portalNext("standard", params.next) ?? (params.googleError === "existing_account" ? "/google-link" : undefined);
  const googleEnabled = Boolean(firebaseGoogleConfig());
  const user = await getCurrentUser();
  if (user) redirect(user.role === "super_admin" ? ROLE_HOME[user.role] : next ?? ROLE_HOME[user.role]);
  return (
    <>
      <h1 className="text-3xl tracking-tight sm:text-4xl">Welcome back</h1>
      <p className="mt-3 text-muted">Sign in to manage your events, registrations and certificates.</p>
      <p className="mb-7 mt-2 text-muted">New to EcoCare Mission? <Link className="link" href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}>Create an account</Link></p>
      {googleError && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{googleError}</p>}
      <GoogleSignIn next={next} enabled={googleEnabled} />
      <ApiForm action="/api/auth/login" submitLabel="Sign in" redirectTo={next} hard startsSession footer={<Link className="link" href="/forgot-password">Forgot password?</Link>}>
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <PasswordField label="Password" name="password" autoComplete="current-password" required />
      </ApiForm>
      <p className="mt-9 border-t border-line pt-5 text-muted">Represent an organisation? <Link className="link" href="/contact">Request NGO access</Link>.</p>
      {googleEnabled && <p className="mt-3 text-sm text-muted">Already use a password? <Link className="link" href="/google-link">Connect Google to your existing account</Link>.</p>}
    </>
  );
}
