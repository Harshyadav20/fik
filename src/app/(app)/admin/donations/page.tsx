import { and, desc, eq, isNull } from "drizzle-orm";
import { ActionButton } from "@/components/forms/action-button";
import { ApiForm } from "@/components/forms/api-form";
import { Field, Select, TextArea } from "@/components/forms/fields";
import { Modal } from "@/components/modal";
import { DataTable, EmptyState, FilterSelect, Filters, PageHeader, Pagination, Section, StatusBadge } from "@/components/ui";
import { db } from "@/db";
import { collectionCentres, donations, impactRecords } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { DONATION_LABELS, METRICS, PAGE_SIZE, formatDonation, formatQuantity } from "@/lib/constants";
import { readFilters, type PageProps } from "@/lib/search-params";
import { formatDate, toDateInputValue } from "@/lib/time";

export const metadata = { title: "Donations" };
const TYPES = ["clothes", "plastic", "money", "other"] as const;
const STATUSES = ["pledged", "received", "cancelled"] as const;

export default async function DonationsPage({ searchParams }: PageProps) {
  await requireAdmin();
  const { type, status, page } = await readFilters(searchParams, { type: TYPES, status: STATUSES });
  const where = and(
    type ? eq(donations.type, type as (typeof TYPES)[number]) : undefined,
    status ? eq(donations.status, status as (typeof STATUSES)[number]) : undefined,
  );
  const [rows, total, centres, processed] = await Promise.all([
    db.query.donations.findMany({ where, with: { centre: { columns: { name: true } } }, orderBy: desc(donations.createdAt), limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    db.$count(donations, where),
    db.select({ value: collectionCentres.id, label: collectionCentres.name }).from(collectionCentres).where(eq(collectionCentres.isActive, true)),
    db.query.impactRecords.findMany({ where: and(isNull(impactRecords.eventId), isNull(impactRecords.donationId)), with: { centre: { columns: { name: true } } }, orderBy: desc(impactRecords.recordedOn), limit: 30 }),
  ]);
  const centreSelect = <Select label="Collection centre" name="centreId" placeholder="Not set" options={centres} />;
  const today = toDateInputValue(new Date());
  return (
    <>
      <PageHeader title="Donations" description="Track donations from registration to receipt. Received items count towards public totals." actions={
        <Modal trigger="Record donation" title="Record a donation" variant="primary" size="md">
          <ApiForm action="/api/donations" submitLabel="Record donation">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Type" name="type" required options={TYPES.map((t) => ({ value: t, label: DONATION_LABELS[t] }))} />
              <Field label="Quantity" name="quantity" type="number" required min={0.01} step="any" hint="Pieces, kg or rupees." />
              <Field label="Donor name" name="donorName" required minLength={2} maxLength={100} />
              <Field label="Phone" name="donorPhone" type="tel" />
              <Field label="Email" name="donorEmail" type="email" />
              <Field label="Category" name="category" maxLength={80} placeholder="Winter wear, PET bottles…" />
              {centreSelect}
              <Select label="Status" name="status" required options={[{ value: "received", label: "Received" }, { value: "pledged", label: "Registered, not received" }]} />
            </div>
            <TextArea label="Note" name="note" rows={2} maxLength={500} />
          </ApiForm>
        </Modal>
      } />
      <Filters action="/admin/donations">
        <FilterSelect label="Type" name="type" value={type} options={TYPES.map((t) => [t, DONATION_LABELS[t]])} />
        <FilterSelect label="Status" name="status" value={status} options={[["pledged", "Registered"], ["received", "Received"], ["cancelled", "Cancelled"]]} />
      </Filters>
      <DataTable
        caption="Donations"
        rows={rows}
        empty={<EmptyState title="No donations found">Donations registered on the website will appear here.</EmptyState>}
        columns={[
          { header: "Donation", cell: (d) => <><b>{formatDonation(d.type, d.quantity)}</b><p className="text-sm text-muted">{DONATION_LABELS[d.type]}{d.category && `, ${d.category}`}</p>{d.note && <p className="max-w-xs text-sm text-muted">“{d.note}”</p>}</> },
          { header: "Donor", cell: (d) => <>{d.donorName}<p className="text-sm text-muted">{d.donorPhone}</p><p className="break-all text-sm text-muted">{d.donorEmail}</p></> },
          { header: "Centre", cell: (d) => d.centre?.name ?? "–" },
          { header: "Status", cell: (d) => <><StatusBadge status={d.status} /><p className="mt-1 text-sm text-muted">{formatDate(d.receivedAt ?? d.createdAt)}</p></> },
          { header: "Actions", cell: (d) => (
            <div className="flex flex-wrap gap-1.5 md:justify-end">
              {d.status !== "received" && (
                <Modal trigger="Mark received" title="Mark as received" variant="primary">
                  <ApiForm action={`/api/donations/${d.id}`} method="PATCH" submitLabel="Mark received" extra={{ status: "received" }}>
                    <Field label="Quantity received" name="quantity" type="number" required min={0.01} step="any" defaultValue={d.quantity} hint="Correct the estimate if the count or weight differs." />
                  </ApiForm>
                </Modal>
              )}
              {d.status === "pledged" && <ActionButton url={`/api/donations/${d.id}`} body={{ status: "cancelled" }} variant="danger" confirm={{ title: "Cancel this donation?", text: "Use this when the donor will not be bringing it.", label: "Cancel donation" }}>Cancel</ActionButton>}
              {d.status === "received" && <ActionButton url={`/api/donations/${d.id}`} body={{ status: "pledged" }} confirm={{ title: "Undo receipt?", text: "It will be removed from the public totals.", label: "Undo" }}>Undo receipt</ActionButton>}
            </div>
          ) },
        ]}
      />
      <Pagination page={page} total={total} pageSize={PAGE_SIZE} params={{ type, status }} path="/admin/donations" />

      <div className="mt-12">
        <Section title="Reuse and recycling" description="Record what happened to collected material after sorting." actions={
          <Modal trigger="Add record" title="Add a processing record" size="md">
            <ApiForm action="/api/impact" submitLabel="Add record">
              <Select label="What happened" name="metric" required options={(["plastic_recycled_kg", "clothes_distributed", "clothes_recycled", "trees_planted", "trees_surviving"] as const).map((m) => ({ value: m, label: `${METRICS[m].label} (${METRICS[m].unit})` }))} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Quantity" name="quantity" type="number" required min={0.01} step="any" />
                <Field label="Date" name="recordedOn" type="date" required defaultValue={today} max={today} />
                <Field label="Category" name="category" maxLength={80} />
                {centreSelect}
              </div>
              <Field label="Note" name="note" maxLength={300} placeholder="Recycler or receiving organisation" />
            </ApiForm>
          </Modal>
        }>
          <DataTable
            caption="Processing records"
            rows={processed}
            empty={<EmptyState title="No records yet">Add a record when material leaves for reuse or recycling.</EmptyState>}
            columns={[
              { header: "Record", cell: (r) => <><b>{formatQuantity(r.quantity)} {METRICS[r.metric].unit}</b><p className="text-sm text-muted">{METRICS[r.metric].label}</p></> },
              { header: "Category", cell: (r) => r.category ?? "–" },
              { header: "Centre", cell: (r) => r.centre?.name ?? "–" },
              { header: "Date", cell: (r) => formatDate(r.recordedOn) },
              { header: "Note", cell: (r) => r.note ?? "–" },
              { header: "Actions", cell: (r) => <ActionButton url={`/api/impact/${r.id}`} method="DELETE" variant="danger" confirm={{ title: "Remove this record?", text: "The public totals will go down by this amount.", label: "Remove" }}>Remove</ActionButton> },
            ]}
          />
        </Section>
      </div>
    </>
  );
}
