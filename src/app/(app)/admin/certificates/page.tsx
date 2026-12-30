import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ActionButton } from "@/components/forms/action-button";
import { DataTable, EmptyState, PageHeader, Pagination, StatusBadge, buttonClass, FilterTabs } from "@/components/ui";
import { db } from "@/db";
import { certificates } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { PAGE_SIZE } from "@/lib/constants";
import { readFilters, type PageProps } from "@/lib/search-params";
import { formatDate } from "@/lib/time";

export const metadata = { title: "Certificates" };
const STATUSES = ["pending", "approved", "revoked"] as const;

export default async function AdminCertificatesPage({ searchParams }: PageProps) {
  await requireAdmin();
  const { status, page } = await readFilters(searchParams, { status: STATUSES });
  const where = status ? eq(certificates.status, status as (typeof STATUSES)[number]) : undefined;
  const [rows, total] = await Promise.all([
    db.select().from(certificates).where(where).orderBy(desc(certificates.createdAt)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    db.$count(certificates, where),
  ]);
  return (
    <>
      <PageHeader title="Certificates" description="Review certificates requested by coordinators. To issue one yourself, open the event." actions={<><a href="/api/certificates/template?variant=event" target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>Preview certificate template</a><Link href="/admin/ngo-certificates" className={buttonClass("secondary")}>NGO certificates</Link></>} />
      <div className="mb-4"><FilterTabs label="Filter by status" name="status" value={status} path="/admin/certificates" options={[["pending", "Pending"], ["approved", "Approved"], ["revoked", "Revoked"]]} /></div>
      <DataTable
        caption="Certificates"
        rows={rows}
        empty={<EmptyState title="No certificates found">Certificates can be requested once attendance has been recorded.</EmptyState>}
        columns={[
          { header: "Recipient", cell: (c) => <><b>{c.recipientName}</b><p className="text-sm text-muted">{c.number}</p></> },
          { header: "Event", cell: (c) => <>{c.eventTitle}<p className="text-sm text-muted">{formatDate(c.eventDate)}</p></> },
          { header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
          { header: "Actions", cell: (c) => (
            <div className="flex flex-wrap gap-1.5 md:justify-end">
              {c.status === "approved"
                ? <>
                    <a href={`/api/certificates/${c.id}/download`} className={buttonClass("secondary", "sm")}>Download</a>
                    <ActionButton url={`/api/certificates/${c.id}`} body={{ status: "revoked" }} variant="danger" confirm={{ title: "Revoke this certificate?", text: "The recipient will no longer be able to download it.", label: "Revoke" }}>Revoke</ActionButton>
                  </>
                : <ActionButton url={`/api/certificates/${c.id}`} body={{ status: "approved" }} variant="primary">Approve</ActionButton>}
            </div>
          ) },
        ]}
      />
      <Pagination page={page} total={total} pageSize={PAGE_SIZE} params={{ status }} path="/admin/certificates" />
    </>
  );
}
