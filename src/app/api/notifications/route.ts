import { and, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { authRoute, parseBody } from "@/lib/api";
import { db } from "@/db";
import { notifications } from "@/db/schema";

export const GET = authRoute("any", async ({ user }) => ({
  notifications: await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(100),
}));

/** Marks one notification read, or all of them when no id is given. */
export const PATCH = authRoute("any", async ({ req, user }) => {
  const { id } = await parseBody(req, z.object({ id: z.uuid().optional() }));
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt), id ? eq(notifications.id, id) : undefined));
  return { ok: true };
});
