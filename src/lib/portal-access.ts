import { and, eq, inArray } from "drizzle-orm";
import { ngos, ngoMemberships } from "../db/schema";
import type { Executor } from "../db";
import type { LoginPortal } from "./login-portal";
import type { SessionUser } from "./session";

/** Partner membership is separate from a person's volunteer role. Pending NGOs may only see waiting status; management APIs still require active approval. */
export async function canUseLoginPortal(db: Executor, user: Pick<SessionUser, "id" | "role">, portal: LoginPortal): Promise<boolean> {
  if (portal === "standard") return user.role !== "super_admin";
  if (portal === "admin") return user.role === "super_admin";
  if (user.role === "super_admin") return true;
  const [membership] = await db.select({ id: ngoMemberships.id })
    .from(ngoMemberships).innerJoin(ngos, eq(ngos.id, ngoMemberships.ngoId))
    .where(and(eq(ngoMemberships.userId, user.id), eq(ngoMemberships.isActive, true), inArray(ngos.status, ["active", "pending"])))
    .limit(1);
  return Boolean(membership);
}
