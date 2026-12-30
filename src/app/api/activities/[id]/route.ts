import { count, eq } from "drizzle-orm";
import { ApiError, authRoute, notFound, parseId, parsePatch } from "@/lib/api";
import { db } from "@/db";
import { activities, events } from "@/db/schema";
import { audit } from "@/lib/audit";
import { activitySchema } from "@/lib/validators";

export const PATCH = authRoute<{ id: string }>(["super_admin"], async ({ req, params, user }) => {
  const id = parseId(params.id, "Activity");
  const patch = await parsePatch(req, activitySchema);
  // The slug stays put, so existing links keep working after a rename.
  const [activity] = await db.update(activities).set(patch).where(eq(activities.id, id)).returning();
  if (!activity) throw notFound("Activity");
  await audit(user.id, "update", "activity", id, { fields: Object.keys(patch) });
  return { activity, message: "Initiative saved." };
});

export const DELETE = authRoute<{ id: string }>(["super_admin"], async ({ params, user }) => {
  const id = parseId(params.id, "Activity");
  const [used] = await db.select({ n: count() }).from(events).where(eq(events.activityId, id));
  if (used.n > 0) throw new ApiError(409, "This activity has events. Unpublish it instead, so their records are kept.");
  const [activity] = await db.delete(activities).where(eq(activities.id, id)).returning();
  if (!activity) throw notFound("Activity");
  await audit(user.id, "delete", "activity", id, { title: activity.title });
  return { message: "Initiative deleted." };
});
