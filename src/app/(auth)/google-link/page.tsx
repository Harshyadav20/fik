import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GoogleConnectButton } from "@/components/forms/google-button";
import { ROLE_HOME } from "@/lib/constants";
import { googleErrorMessage } from "@/lib/google-flow";
import { firebaseGoogleConfig, googleIsLinked } from "@/lib/firebase-google";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Connect Google sign-in" };

export default async function GoogleLinkPage({ searchParams }: { searchParams: Promise<{ googleError?: string; connected?: string }> }) {
  const current = await getCurrentUser();
  if (!current) redirect("/login?next=%2Fgoogle-link");
  const params = await searchParams;
  const config = firebaseGoogleConfig();
  const linked = config ? await googleIsLinked(current.id) : false;
  const error = googleErrorMessage(params.googleError);
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">Connect your Google account</h1>
      <p className="mt-3 text-muted">Signed in as <strong>{current.email}</strong>. Connect the Google account with the same email address. Your role and password stay the same.</p>
      {error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
      {linked ? (
        <div className="my-6 rounded-xl bg-tint p-4 text-brand-dark" role="status">Google sign-in is connected. You can use either your password or Google next time you sign in.</div>
      ) : config ? (
        <div className="my-6"><GoogleConnectButton /></div>
      ) : (
        <p className="my-6 text-sm text-muted">Google sign-in is not enabled on this site yet. Your current email and password still work.</p>
      )}
      <Link className="link self-start" href={ROLE_HOME[current.role]}>Back to your dashboard</Link>
    </>
  );
}
