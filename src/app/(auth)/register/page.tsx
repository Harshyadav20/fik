import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApiForm } from "@/components/forms/api-form";
import { Checkbox } from "@/components/forms/fields";
import { AccountFields } from "@/components/site/account-fields";
import { ROLE_HOME } from "@/lib/constants";
import { portalNext } from "@/lib/login-portal";
import { getCurrentUser } from "@/lib/session";
import { firebaseGoogleConfig } from "@/lib/firebase-google";
import { googleErrorMessage } from "@/lib/google-flow";
import { GoogleSignIn } from "@/components/forms/google-button";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string; googleError?: string }> }) {
  const params = await searchParams;
  const googleError = googleErrorMessage(params.googleError);
  const next = portalNext("standard", params.next) ?? (params.googleError === "existing_account" ? "/google-link" : undefined);
  const googleEnabled = Boolean(firebaseGoogleConfig());
  const user = await getCurrentUser();
  if (user) redirect(user.role === "super_admin" ? ROLE_HOME[user.role] : next ?? ROLE_HOME[user.role]);
  return (
    <>
      <h1 className="text-3xl tracking-tight sm:text-4xl">Create your volunteer account</h1>
      <p className="mt-3 text-muted">Register for events, track your hours and download certificates.</p>
      <p className="mb-7 mt-2 text-muted">Already have an account? <Link className="link" href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>Sign in</Link></p>
      {googleError && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{googleError}</p>}
      <GoogleSignIn next={next} register enabled={googleEnabled} />
      <ApiForm action="/api/auth/register" submitLabel="Create account" redirectTo={next ?? "/dashboard"} hard startsSession>
        <AccountFields />
        <Checkbox name="agree" required label={<>I agree to the <Link className="link" href="/terms">terms</Link> and <Link className="link" href="/privacy">privacy policy</Link>.</>} />
      </ApiForm>
    </>
  );
}
