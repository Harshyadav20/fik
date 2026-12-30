import type { Metadata } from "next";
import { PrivilegedLogin, type PrivateLoginParams } from "@/components/forms/privileged-login";
export const metadata: Metadata = { title: "Administrator sign in", robots: { index: false, follow: false } };
export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<PrivateLoginParams> }) {
  return <PrivilegedLogin portal="admin" params={await searchParams} />;
}
