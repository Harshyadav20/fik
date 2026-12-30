import { and, count, eq, inArray } from "drizzle-orm";
import { NewUserButton, UserTable, getUsers } from "@/components/app/user-table";
import { EmptyState, FilterSearch, Filters, PageHeader, Pagination } from "@/components/ui";
import { db } from "@/db";
import { events, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { PAGE_SIZE } from "@/lib/constants";
import { readFilters, type PageProps } from "@/lib/search-params";

export const metadata = { title: "Coordinators" };

export default async function CoordinatorsPage({ searchParams }: PageProps) {
  const admin = await requireAdmin();
  const { q, page } = await readFilters(searchParams);
  const { rows, total } = await getUsers({ q, role: "coordinator", page });
  const load = rows.length
    ? await db
        .select({ name: users.name, n: count() })
        .from(events)
        .innerJoin(users, eq(users.id, events.coordinatorId))
        .where(and(inArray(events.coordinatorId, rows.map((r) => r.id)), inArray(events.status, ["draft", "published"])))
        .groupBy(users.id)
    : [];
  return (
    <>
      <PageHeader title="Coordinators" description="People who run events. To promote an existing volunteer, change their role in Users." actions={<NewUserButton role="coordinator" />} />
      <Filters action="/admin/coordinators"><FilterSearch value={q} placeholder="Name or email" /></Filters>
      <UserTable rows={rows} currentUserId={admin.id} empty={<EmptyState title="No coordinators found">Add a coordinator and assign events to them.</EmptyState>} />
      <Pagination page={page} total={total} pageSize={PAGE_SIZE} params={{ q }} path="/admin/coordinators" />
      {load.length > 0 && <p className="mt-6 text-muted">Open events: {load.map((l) => `${l.name} (${l.n})`).join(", ")}</p>}
    </>
  );
}
