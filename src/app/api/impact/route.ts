import { publicRoute, ApiError, authRoute, parseBody } from "@/lib/api";
import { db } from "@/db";
import { impactRecords } from "@/db/schema";
import { audit } from "@/lib/audit";
import { getManagedEvent } from "@/lib/events";
import { getPublicImpact } from "@/lib/stats";
import { impactSchema } from "@/lib/validators";

export const GET = publicRoute(() => getPublicImpact());

/** Records a campaign result. Coordinators must attach it to an event they manage. */
export const POST = authRoute(["coordinator", "super_admin"], async ({ req, user }) => {
  const input = await parseBody(req, impactSchema);
  if (input.eventId) {
    const event = await getManagedEvent(user, input.eventId);
    if (event.startsAt > new Date()) throw new ApiError(409, "Results can be recorded once the event has started.");
  } else if (user.role === "coordinator") {
    throw new ApiError(422, "Please check the highlighted fields.", { eventId: "Choose one of your events." });
  }
  const [record] = await db
    .insert(impactRecords)
    .values({ ...input, recordedOn: input.recordedOn ?? new Date(), recordedById: user.id })
    .returning();
  await audit(user.id, "create", "impact_record", record.id, { metric: record.metric, quantity: record.quantity });
  return Response.json({ record, message: "Result recorded." }, { status: 201 });
});
