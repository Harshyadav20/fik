import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { authRoute, parseBody, parseQuery } from "@/lib/api";
import { db } from "@/db";
import { registrations } from "@/db/schema";
import { getManagedEvent, registerForEvent } from "@/lib/events";
import { rateLimit } from "@/lib/rate-limit";
import { registrationSchema } from "@/lib/validators";

const query = z.object({ eventId: z.uuid().optional() });

/** With `eventId`, the people registered for an event you manage. Without it, your own registrations. */
export const GET = authRoute("any", async ({ req, user }) => {
  const { eventId } = parseQuery(req, query);
  if (eventId) {
    await getManagedEvent(user, eventId);
    const rows = await db.query.registrations.findMany({
      where: eq(registrations.eventId, eventId),
      with: {
        user: { columns: { id: true, name: true, email: true }, with: { profile: { columns: { phone: true } } } },
        attendance: { columns: { attended: true, hours: true } },
      },
      orderBy: desc(registrations.createdAt),
    });
    return { registrations: rows };
  }
  const rows = await db.query.registrations.findMany({
    where: and(eq(registrations.userId, user.id)),
    with: {
      event: { columns: { id: true, title: true, slug: true, venue: true, startsAt: true, endsAt: true, status: true } },
      attendance: { columns: { attended: true, hours: true } },
    },
    orderBy: desc(registrations.createdAt),
  });
  return { registrations: rows };
});

export const POST = authRoute("any", async ({ req, user }) => {
  await rateLimit(`registration:${user.id}`, 30, 3600);
  const registration = await registerForEvent(user, await parseBody(req, registrationSchema));
  return Response.json(
    { registration, message: "You are registered. The coordinator will confirm your place." },
    { status: 201 },
  );
});
