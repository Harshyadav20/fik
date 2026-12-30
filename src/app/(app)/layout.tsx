import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { Shell } from "@/components/app/shell";
import { db } from "@/db";
import { ngoMemberships } from "@/db/schema";
import { countUnread } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { robots: { index: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Each section redirects signed-out visitors itself, so it can bring them back after login.
  const user = await getCurrentUser();
  if (!user) return children;
  const [unread, [membership]] = await Promise.all([
    countUnread(user.id),
    db.select({ id: ngoMemberships.id }).from(ngoMemberships).where(and(eq(ngoMemberships.userId, user.id), eq(ngoMemberships.isActive, true))).limit(1),
  ]);
  return <Shell user={user} unread={unread} managesNgo={Boolean(membership)}>{children}</Shell>;
}
