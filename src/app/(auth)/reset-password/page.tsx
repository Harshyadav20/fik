import type { Metadata } from "next";
import Link from "next/link";
import { ApiForm } from "@/components/forms/api-form";
import { PasswordField } from "@/components/forms/fields";
import { buttonClass } from "@/components/ui";

/** The token is in the address, so it must not leak through the Referer header. */
export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <>
        <h1 className="text-3xl tracking-tight sm:text-4xl">This link is incomplete</h1>
        <p className="mb-7 mt-2 text-muted">Open the full link from your email, or request a new one.</p>
        <Link href="/forgot-password" className={buttonClass("primary", "md", "self-start")}>Request a new link</Link>
      </>
    );
  }
  return (
    <>
      <h1 className="text-3xl tracking-tight sm:text-4xl">Choose a new password</h1>
      <p className="mb-7 mt-2 text-muted">For your security, you will be signed out on all other devices.</p>
      <ApiForm action="/api/auth/reset-password" submitLabel="Save password" extra={{ token }} hard>
        <PasswordField label="New password" name="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters (12 for administrators), with a letter and a number." />
      </ApiForm>
    </>
  );
}
