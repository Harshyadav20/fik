import type { Metadata } from "next";
import { PrivilegedLogin, type PrivateLoginParams } from "@/components/forms/privileged-login";
export const metadata: Metadata = { title: "NGO sign in", robots: { index: false, follow: false } };
export default async function OrganisationLoginPage({ searchParams }: { searchParams: Promise<PrivateLoginParams> }) {
  return <PrivilegedLogin portal="organisation" params={await searchParams} />;
}
