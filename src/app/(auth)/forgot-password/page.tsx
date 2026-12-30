import type { Metadata } from "next";
import Link from "next/link";
import { ApiForm } from "@/components/forms/api-form";
import { Field } from "@/components/forms/fields";
import { parseLoginPortal, portalLoginPath } from "@/lib/login-portal";

export const metadata: Metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ portal?: string }> }) {
  const portal = parseLoginPortal((await searchParams).portal) ?? "standard";
  return (
    <>
      <h1 className="text-3xl tracking-tight sm:text-4xl">Reset your password</h1>
      <p className="mb-7 mt-2 text-muted">Enter the email linked to your account. We will send you a link to choose a new password.</p>
      <ApiForm action="/api/auth/forgot-password" submitLabel="Send reset link" finish footer={<Link className="link" href={portalLoginPath(portal)}>Back to sign in</Link>}>
        <Field label="Email" name="email" type="email" autoComplete="email" required />
      </ApiForm>
    </>
  );
}
