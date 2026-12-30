import { desc, eq } from "drizzle-orm";
import { DataTable, EmptyState, PageHeader, Pagination } from "@/components/ui";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { readFilters, type PageProps } from "@/lib/search-params";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Audit log" };
const SIZE = 50;
const words = (value: string) => value.replaceAll("_", " ");

export default async function AuditPage({ searchParams }: PageProps) {
  await requireAdmin();
  const { page } = await readFilters(searchParams);
  const [rows, total] = await Promise.all([
    db
      .select({ id: auditLogs.id, action: auditLogs.action, entity: auditLogs.entity, details: auditLogs.details, createdAt: auditLogs.createdAt, actor: users.name })
      .from(auditLogs)
      .leftJoin(users, eq(users.id, auditLogs.actorId))
      .orderBy(desc(auditLogs.createdAt))
      .limit(SIZE)
      .offset((page - 1) * SIZE),
    db.$count(auditLogs),
  ]);
  return (
    <>
      <PageHeader title="Audit log" description="A read-only record of important changes." />
      <DataTable
        caption="Audit log"
        rows={rows}
        empty={<EmptyState title="No activity recorded yet">Important changes will be listed here automatically.</EmptyState>}
        columns={[
          { header: "When", cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.createdAt)}</span> },
          { header: "Who", cell: (r) => r.actor ?? "System" },
          { header: "Action", cell: (r) => <><b className="capitalize">{words(r.action)}</b> {words(r.entity)}</> },
          { header: "Details", cell: (r) => <code className="break-all text-sm text-muted">{Object.keys(r.details).length ? JSON.stringify(r.details) : "–"}</code> },
        ]}
      />
      <Pagination page={page} total={total} pageSize={SIZE} params={{}} path="/admin/audit" />
    </>
  );
}
