import { and, asc, eq, gte, inArray } from "drizzle-orm";
import { z } from "zod";
import { ApiError, authRoute, parseBody, parseQuery, publicRoute } from "@/lib/api";
import { db } from "@/db";
import { activities, events } from "@/db/schema";
import { audit, notify } from "@/lib/audit";
import { assertCoordinator } from "@/lib/events";
import { uniqueSlug } from "@/lib/slug";
import { eventSchema } from "@/lib/validators";

const query = z.object({
  scope: z.enum(["public", "managed"]).default("public"),
  activityId: z.uuid().optional(),
  upcoming: z.enum(["true", "false"]).optional(),
});

/** Public by default. `scope=managed` lists what the caller may manage, drafts included. */
export const GET = publicRoute(async ({ req, user }) => {
  const { scope, activityId, upcoming } = parseQuery(req, query);
  const managed = scope === "managed";
  if (managed && (!user || user.role === "volunteer")) throw new ApiError(403, "You do not have permission to do that.");
  const rows = await db.query.events.findMany({
    where: and(
      managed
        ? user!.role === "coordinator"
          ? eq(events.coordinatorId, user!.id)
          : undefined
        : inArray(events.status, ["published", "completed", "cancelled"]),
      activityId ? eq(events.activityId, activityId) : undefined,
      upcoming === "true" ? gte(events.startsAt, new Date()) : undefined,
    ),
    columns: { createdById: false, coordinatorId: managed },
    with: { activity: { columns: { title: true, slug: true, kind: true } } },
    orderBy: asc(events.startsAt),
    limit: 200,
  });
  return { events: rows };
});

export const POST = authRoute(["coordinator", "super_admin"], async ({ req, user }) => {
  const input = await parseBody(req, eventSchema);
  // Coordinators always run the events they create; only admins can assign someone else.
  const coordinatorId = user.role === "coordinator" ? user.id : (input.coordinatorId ?? null);
  if (coordinatorId && user.role === "super_admin") await assertCoordinator(coordinatorId);
  if (input.startsAt <= new Date()) {
    throw new ApiError(422, "Please check the highlighted fields.", { startsAt: "Choose a time in the future." });
  }
  const [activity] = await db.select({ id: activities.id }).from(activities).where(eq(activities.id, input.activityId));
  if (!activity) throw new ApiError(422, "Please check the highlighted fields.", { activityId: "Choose an activity." });

  const [event] = await db
    .insert(events)
    .values({ ...input, coordinatorId, createdById: user.id, slug: uniqueSlug(input.title) })
    .returning();
  await audit(user.id, "create", "event", event.id, { title: event.title, status: event.status });
  if (coordinatorId && coordinatorId !== user.id) {
    await notify(coordinatorId, {
      title: "Event assigned to you",
      body: `You are coordinating ${event.title}.`,
      link: `/coordinator/events/${event.id}`,
    });
  }
  return Response.json({ event, message: "Event created." }, { status: 201 });
});
