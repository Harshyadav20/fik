import { eq } from "drizzle-orm";
import { ApiError, authRoute, forbidden, notFound, parseId } from "@/lib/api";
import { db } from "@/db";
import { impactRecords } from "@/db/schema";
import { audit } from "@/lib/audit";
import { getManagedEvent } from "@/lib/events";

export const DELETE = authRoute<{ id: string }>(["coordinator", "super_admin"], async ({ params, user }) => {
  const id = parseId(params.id);
  const [record] = await db.select().from(impactRecords).where(eq(impactRecords.id, id));
  if (!record) throw notFound();
  if (record.eventId) await getManagedEvent(user, record.eventId);
  else if (user.role !== "super_admin") throw forbidden();
  if (record.donationId || record.registrationId) {
    throw new ApiError(409, "This figure comes from a donation or attendance record. Change that record instead.");
  }
  await db.delete(impactRecords).where(eq(impactRecords.id, id));
  await audit(user.id, "delete", "impact_record", id, { metric: record.metric, quantity: record.quantity });
  return { message: "Result removed." };
});
