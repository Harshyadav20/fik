import { count, eq } from "drizzle-orm";
import { ApiError, authRoute, parseId, parsePatch } from "@/lib/api";
import { db } from "@/db";
import { events, impactRecords, registrations } from "@/db/schema";
import { audit, notify } from "@/lib/audit";
import { getManagedEvent, updateEvent } from "@/lib/events";
import { updateEventSchema } from "@/lib/validators";

export const PATCH = authRoute<{ id: string }>(["coordinator", "super_admin"], async ({ req, params, user }) => {
  const id = parseId(params.id, "Event");
  const patch = await parsePatch(req, updateEventSchema);
  const before = await getManagedEvent(user, id);
  const event = await updateEvent(user, id, patch);
  await audit(user.id, patch.status && patch.status !== before.status ? patch.status : "update", "event", id, {
    title: event.title,
    fields: Object.keys(patch),
  });
  if (event.coordinatorId && event.coordinatorId !== before.coordinatorId && event.coordinatorId !== user.id) {
    await notify(event.coordinatorId, {
      title: "Event assigned to you",
      body: `You are coordinating ${event.title}.`,
      link: `/coordinator/events/${event.id}`,
    });
  }
  return { event, message: "Event saved." };
});

export const DELETE = authRoute<{ id: string }>(["coordinator", "super_admin"], async ({ params, user }) => {
  const id = parseId(params.id, "Event");
  await db.transaction(async (tx) => {
    const event = await getManagedEvent(user, id, tx);
    const [people] = await tx.select({ n: count() }).from(registrations).where(eq(registrations.eventId, id));
    const [records] = await tx.select({ n: count() }).from(impactRecords).where(eq(impactRecords.eventId, id));
    if (people.n > 0 || records.n > 0) {
      throw new ApiError(409, "This event has registrations or results. Cancel it instead, so the records are kept.");
    }
    await tx.delete(events).where(eq(events.id, id));
    await audit(user.id, "delete", "event", id, { title: event.title }, tx);
  });
  return { message: "Event deleted." };
});
