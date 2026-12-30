import { RegistrationTable } from "@/components/app/registration-table";
import { EmptyState, FilterSearch, Filters, PageHeader, Pagination, FilterTabs } from "@/components/ui";
import { requireCoordinator } from "@/lib/auth";
import { PAGE_SIZE } from "@/lib/constants";
import { getManagedRegistrations } from "@/lib/queries";
import { readFilters, type PageProps } from "@/lib/search-params";

export const metadata = { title: "Registrations" };

const PATH = "/coordinator/registrations";
const STATUSES = ["pending", "approved", "rejected", "cancelled"] as const;

export default async function RegistrationsPage({ searchParams }: PageProps) {
  const user = await requireCoordinator();
  const { status, q, page } = await readFilters(searchParams, { status: STATUSES });
  const { rows, total } = await getManagedRegistrations({ coordinatorId: user.id, status, q, page });
  return (
    <>
      <PageHeader title="Registrations" description="Confirm places, then record attendance once an event has started." />
      <div className="mb-4"><FilterTabs label="Filter by status" name="status" value={status} path={PATH} params={{ q }} options={[["pending", "Pending"], ["approved", "Approved"], ["rejected", "Declined"], ["cancelled", "Cancelled"]]} /></div>
      <Filters action={PATH}>
        <FilterSearch value={q} placeholder="Name or email" />
        {status && <input type="hidden" name="status" value={status} />}
      </Filters>
      <RegistrationTable rows={rows} eventLink="/coordinator/events" empty={<EmptyState title="No registrations found">{q || status ? "Try a different search or status." : "New registrations will appear here as people sign up."}</EmptyState>} />
      <Pagination page={page} total={total} pageSize={PAGE_SIZE} params={{ status, q }} path={PATH} />
    </>
  );
}
