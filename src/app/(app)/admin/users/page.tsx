import { NewUserButton, UserTable, getUsers } from "@/components/app/user-table";
import { EmptyState, FilterSearch, FilterSelect, Filters, PageHeader, Pagination } from "@/components/ui";
import type { Role } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { PAGE_SIZE, ROLE_LABELS } from "@/lib/constants";
import { readFilters, type PageProps } from "@/lib/search-params";

export const metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: PageProps) {
  const admin = await requireAdmin();
  const { role, q, page } = await readFilters(searchParams, { role: Object.keys(ROLE_LABELS) });
  const { rows, total } = await getUsers({ q, role: role as Role | undefined, page });
  return (
    <>
      <PageHeader title="Users" description="Manage accounts and roles. New sign-ups are always volunteers." actions={<NewUserButton />} />
      <Filters action="/admin/users">
        <FilterSearch value={q} placeholder="Name or email" />
        <FilterSelect label="Role" name="role" value={role} options={Object.entries(ROLE_LABELS)} />
      </Filters>
      <UserTable rows={rows} currentUserId={admin.id} empty={<EmptyState title="No users found">Try a different search or role.</EmptyState>} />
      <Pagination page={page} total={total} pageSize={PAGE_SIZE} params={{ role, q }} path="/admin/users" />
    </>
  );
}
