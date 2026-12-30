import { and, desc, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { ActionButton } from "@/components/forms/action-button";
import { ApiForm } from "@/components/forms/api-form";
import { Field, Select, TextArea } from "@/components/forms/fields";
import { Modal } from "@/components/modal";
import { DataTable, EmptyState, PageHeader, Section, StatGrid, StatusBadge, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { certificates, events, gallery, impactRecords, registrations, volunteerRecords } from "@/db/schema";
import { KIND_METRICS, METRICS, METRIC_KEYS, formatQuantity } from "@/lib/constants";
import { initiativeName } from "@/lib/initiatives";
import { formatDate, formatRange, toDateInputValue } from "@/lib/time";
import { GalleryManager } from "./gallery-manager";
import { RegistrationTable } from "./registration-table";

/** Everything needed to run one event. The page that renders it must check access first. */
export async function EventManager({ eventId, base, isAdmin }: { eventId: string; base: string; isAdmin: boolean }) {
  const event = (await db.query.events.findFirst({
    where: eq(events.id, eventId),
    with: { activity: true, coordinator: { columns: { name: true } } },
  }))!;
  const [people, results, photos, awaiting] = await Promise.all([
    db.query.registrations.findMany({
      where: eq(registrations.eventId, eventId),
      with: {
        user: { columns: { name: true, email: true }, with: { profile: { columns: { phone: true } } } },
        event: { columns: { id: true, title: true, startsAt: true, status: true }, with: { activity: { columns: { kind: true } } } },
        attendance: { columns: { attended: true, hours: true } },
      },
      orderBy: desc(registrations.createdAt),
    }),
    db.select().from(impactRecords).where(eq(impactRecords.eventId, eventId)).orderBy(desc(impactRecords.recordedOn)),
    db.query.gallery.findMany({ where: eq(gallery.eventId, eventId), with: { event: { columns: { title: true } }, activity: { columns: { title: true } } }, orderBy: desc(gallery.createdAt) }),
    db
      .select({ id: volunteerRecords.id })
      .from(volunteerRecords)
      .leftJoin(certificates, eq(certificates.registrationId, volunteerRecords.registrationId))
      .where(and(eq(volunteerRecords.eventId, eventId), eq(volunteerRecords.attended, true), isNull(certificates.id))),
  ]);
  const held = people.filter((p) => p.status === "pending" || p.status === "approved").length;
  const started = event.startsAt <= new Date();
  const closed = event.status === "cancelled";
  const url = `/api/events/${event.id}`;
  const main = KIND_METRICS[event.activity.kind];
  const metricOptions = [...main, ...METRIC_KEYS.filter((m) => !main.includes(m))].map((m) => ({ value: m, label: `${METRICS[m].label} (${METRICS[m].unit})` }));
  const order = { pending: 0, approved: 1, rejected: 2, cancelled: 3 };

  return (
    <>
      <PageHeader
        title={event.title}
        description={<><StatusBadge status={event.status} /> <span className="ml-1">{initiativeName(event.activity.title)}. {formatRange(event.startsAt, event.endsAt)} at {event.venue}.</span>{isAdmin && <span className="block">Coordinator: {event.coordinator?.name ?? "not assigned"}</span>}</>}
        actions={
          <>
            {event.status !== "draft" && <Link href={`/events/${event.slug}`} className={buttonClass("ghost")}>View page</Link>}
            {!closed && <Link href={`${base}/${event.id}/edit`} className={buttonClass("secondary")}>Edit</Link>}
            {event.status === "draft" && <ActionButton url={url} body={{ status: "published" }} variant="primary" size="md">Publish</ActionButton>}
            {event.status === "published" && started && <ActionButton url={url} body={{ status: "completed" }} variant="primary" size="md" confirm={{ title: "Mark this event as completed?", text: "You can still record attendance and results afterwards.", label: "Mark completed" }}>Mark completed</ActionButton>}
            {event.status === "published" && held === 0 && !started && <ActionButton url={url} body={{ status: "draft" }} size="md">Unpublish</ActionButton>}
            {event.status === "completed" && <ActionButton url={url} body={{ status: "published" }} size="md">Reopen</ActionButton>}
            {event.status === "published" && <ActionButton url={url} body={{ status: "cancelled" }} variant="danger" size="md" confirm={{ title: "Cancel this event?", text: `${held} registered ${held === 1 ? "person" : "people"} will be notified. A cancelled event cannot be reopened.`, label: "Cancel event" }}>Cancel event</ActionButton>}
            {people.length === 0 && results.length === 0 && event.status !== "published" && <ActionButton url={url} method="DELETE" variant="danger" size="md" redirectTo={base} confirm={{ title: "Delete this event?", text: "This cannot be undone.", label: "Delete" }}>Delete</ActionButton>}
          </>
        }
      />

      <div className="mb-9"><StatGrid items={[
        { label: "Places taken", value: `${held} / ${event.capacity}` },
        { label: "Waiting for approval", value: people.filter((p) => p.status === "pending").length },
        { label: "Approved", value: people.filter((p) => p.status === "approved").length },
        { label: "Marked present", value: people.filter((p) => p.attendance?.attended).length },
      ]} /></div>

      <Section
        title="Registrations"
        description={started ? "Record attendance for each approved person." : "Attendance opens when the event starts."}
        actions={awaiting.length > 0 && (
          <ActionButton url="/api/certificates" method="POST" body={{ eventId }} variant="secondary" size="md" confirm={{ title: isAdmin ? "Issue certificates?" : "Request certificates?", text: `${awaiting.length} ${awaiting.length === 1 ? "person was" : "people were"} present and ${awaiting.length === 1 ? "does" : "do"} not have a certificate yet.${isAdmin ? "" : " An admin will approve them."}`, label: isAdmin ? "Issue" : "Request" }}>
            {isAdmin ? "Issue" : "Request"} certificates ({awaiting.length})
          </ActionButton>
        )}
      >
        <RegistrationTable rows={people.sort((a, b) => order[a.status] - order[b.status])} empty={<EmptyState title="No registrations yet">{event.status === "draft" ? "Publish the event to open registration." : "People who register will be listed here."}</EmptyState>} />
      </Section>

      <Section
        title="Campaign results"
        description="These figures feed the public impact page."
        actions={!closed && started && (
          <Modal trigger="Add result" title="Add a result" variant="primary" size="md">
            <ApiForm action="/api/impact" submitLabel="Add result" extra={{ eventId }}>
              <Select label="What was measured" name="metric" required options={metricOptions} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Quantity" name="quantity" type="number" required min={0.01} step="any" />
                <Field label="Date" name="recordedOn" type="date" required defaultValue={toDateInputValue(new Date())} max={toDateInputValue(new Date())} />
              </div>
              <Field label="Type or category" name="category" maxLength={80} placeholder="PET bottles, winter wear, neem…" />
              <Field label="Note" name="note" maxLength={300} />
            </ApiForm>
          </Modal>
        )}
      >
        <DataTable
          caption="Recorded results"
          rows={results}
          empty={<EmptyState title="No results recorded">{started ? "Add weights, pieces or saplings once they are counted." : "Results can be added once the event has started."}</EmptyState>}
          columns={[
            { header: "Result", cell: (r) => <><b>{formatQuantity(r.quantity)} {METRICS[r.metric].unit}</b><p className="text-sm text-muted">{METRICS[r.metric].label}</p></> },
            { header: "Category", cell: (r) => r.category ?? "–" },
            { header: "Date", cell: (r) => formatDate(r.recordedOn) },
            { header: "Note", cell: (r) => r.note ?? (r.registrationId ? "From attendance" : "–") },
            { header: "Actions", cell: (r) => !r.registrationId && !r.donationId && <ActionButton url={`/api/impact/${r.id}`} method="DELETE" variant="danger" confirm={{ title: "Remove this result?", text: "The public totals will go down by this amount.", label: "Remove" }}>Remove</ActionButton> },
          ]}
        />
        {!closed && (
          <div className="card mt-4 p-5">
            <ApiForm action={url} method="PATCH" submitLabel="Save update">
              <TextArea label="Progress update" name="progressNote" rows={3} maxLength={1000} defaultValue={event.progressNote ?? ""} hint="Shown on the public event page." />
            </ApiForm>
          </div>
        )}
      </Section>

      <Section title="Photos and videos">
        <GalleryManager items={photos} eventId={eventId} />
      </Section>
    </>
  );
}
