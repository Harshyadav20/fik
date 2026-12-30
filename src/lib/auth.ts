import "server-only";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { canUseLoginPortal } from "./portal-access";
import { portalForPath, portalLoginPath } from "./login-portal";
import type { Role } from "@/db/schema";
import { ROLE_HOME } from "./constants";
import { getCurrentUser, type SessionUser } from "./session";

/** Guards a page. Every protected page calls this itself; layouts alone do not re-run on navigation. */
export async function requirePageUser(roles?: Role[], next?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    const entry = portalLoginPath(portalForPath(next));
    redirect(next ? `${entry}?next=${encodeURIComponent(next)}` : entry);
  }
  if (roles && !roles.includes(user.role)) redirect(ROLE_HOME[user.role]);
  return user;
}

export const requireAdmin = () => requirePageUser(["super_admin"], "/admin");
export const requireCoordinator = () => requirePageUser(["coordinator"], "/coordinator");

/** Requires a valid NGO membership (including awaiting approval) or super-admin. */
export async function requireOrganisation() {
  const user = await requirePageUser(undefined, "/ngo");
  if (!await canUseLoginPortal(db, user, "organisation")) notFound();
  return user;
}
