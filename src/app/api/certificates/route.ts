import { randomBytes } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { ApiError, authRoute, notFound, parseBody } from "@/lib/api";
import { db } from "@/db";
import { certificates, events, registrations, users, volunteerRecords } from "@/db/schema";
import { audit, notify, notifyAdmins } from "@/lib/audit";
import { canManage } from "@/lib/events";
import { canPrintName } from "@/lib/pdf";
import { issueCertificateSchema } from "@/lib/validators";

const certificateNumber = () => `ECM-${new Date().getFullYear()}-${randomBytes(5).toString("hex").toUpperCase()}`;

/** Admins see all certificates; everyone else sees their own approved ones. */
export const GET = authRoute("any", async ({ user }) => ({
  certificates: await db
    .select()
    .from(certificates)
    .where(
      user.role === "super_admin"
        ? undefined
        : and(eq(certificates.userId, user.id), eq(certificates.status, "approved")),
    )
    .orderBy(desc(certificates.createdAt))
    .limit(200),
}));

/**
 * Issues certificates to one participant or everyone who attended an event. A
 * coordinator's request waits for an admin; an admin's is approved straight away.
 */
export const POST = authRoute(["coordinator", "super_admin"], async ({ req, user }) => {
  const input = await parseBody(req, issueCertificateSchema);
  const rows = await db
    .select({ registrationId: registrations.id, userId: users.id, name: users.name, event: events })
    .from(volunteerRecords)
    .innerJoin(registrations, eq(registrations.id, volunteerRecords.registrationId))
    .innerJoin(users, eq(users.id, registrations.userId))
    .innerJoin(events, eq(events.id, registrations.eventId))
    .leftJoin(certificates, eq(certificates.registrationId, registrations.id))
    .where(
      and(
        eq(volunteerRecords.attended, true),
        isNull(certificates.id),
        input.registrationId ? eq(registrations.id, input.registrationId) : eq(registrations.eventId, input.eventId!),
      ),
    );
  if (rows.length === 0) {
    throw new ApiError(409, "Nobody is waiting for a certificate. Mark people present first, or check whether they already have one.");
  }
  if (!canManage(user, rows[0].event)) throw notFound("Event");

  const printable = await Promise.all(rows.map((r) => canPrintName(r.name)));
  const ready = rows.filter((_, i) => printable[i]);
  if (ready.length === 0) {
    throw new ApiError(422, "Certificates can only print names in Latin letters. Ask the participant to update their profile name.");
  }

  const approved = user.role === "super_admin";
  const issued = await db.transaction(async (tx) => {
    const created = await tx
      .insert(certificates)
      .values(
        ready.map((r) => ({
          number: certificateNumber(),
          registrationId: r.registrationId,
          userId: r.userId,
          recipientName: r.name,
          eventTitle: r.event.title,
          eventDate: r.event.startsAt,
          requestedById: user.id,
          ...(approved ? { status: "approved" as const, approvedById: user.id, approvedAt: new Date() } : {}),
        })),
      )
      .onConflictDoNothing({ target: certificates.registrationId })
      .returning();
    const title = ready[0].event.title;
    if (approved) {
      await notify(
        created.map((c) => c.userId),
        { title: "Certificate ready", body: `Your certificate for ${title} is ready to download.`, link: "/dashboard/certificates" },
        tx,
      );
    } else {
      await notifyAdmins(
        { title: "Certificates to approve", body: `${created.length} for ${title}.`, link: "/admin/certificates" },
        tx,
      );
    }
    await audit(user.id, approved ? "issue" : "request", "certificate", ready[0].event.id, { event: title, count: created.length }, tx);
    return created;
  });
  const skipped = rows.length - ready.length;
  const what = `${issued.length} certificate${issued.length === 1 ? "" : "s"}`;
  return Response.json(
    {
      count: issued.length,
      message:
        (approved ? `${what} issued.` : `${what} sent for admin approval.`) +
        (skipped ? ` ${skipped} skipped because the name is not in Latin letters.` : ""),
    },
    { status: 201 },
  );
});
