import "server-only";
import { db, type Executor } from "@/db";
import { auditLogs, notifications, users } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export async function audit(
  actorId: string | null,
  action: string,
  entity: string,
  entityId?: string | null,
  details: Record<string, unknown> = {},
  tx: Executor = db,
) {
  await tx.insert(auditLogs).values({ actorId, action, entity, entityId, details });
}

type Notice = { title: string; body: string; link?: string };

export async function notify(userIds: string | string[], notice: Notice, tx: Executor = db) {
  const ids = [...new Set([userIds].flat())];
  if (ids.length) await tx.insert(notifications).values(ids.map((userId) => ({ userId, ...notice })));
}

export async function notifyAdmins(notice: Notice, tx: Executor = db) {
  const admins = await tx
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.role, "super_admin"), eq(users.isActive, true)));
  await notify(admins.map((a) => a.id), notice, tx);
}
