import { and, desc, eq, sql } from "drizzle-orm";
import { ActionButton } from "@/components/forms/action-button";
import { DataTable, EmptyState, PageHeader, Pagination, StatusBadge, FilterTabs } from "@/components/ui";
import { initiativeName } from "@/lib/initiatives";
import { db } from "@/db";
import { activities, profiles, users, volunteerApplications as apps, volunteerRecords } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { PAGE_SIZE, formatQuantity } from "@/lib/constants";
import { readFilters, type PageProps } from "@/lib/search-params";
import { formatDate } from "@/lib/time";

export const metadata = { title: "Volunteers" };
const STATUSES = ["pending", "approved", "rejected"] as const;

export default async function VolunteersPage({ searchParams }: PageProps) {
  await requireAdmin();
  const { status, page } = await readFilters(searchParams, { status: STATUSES });
  const where = and(status ? eq(apps.status, status as (typeof STATUSES)[number]) : undefined);
  const [rows, total, names] = await Promise.all([
    db
      .select({
        id: apps.id, name: users.name, email: users.email, phone: profiles.phone, city: profiles.city, skills: profiles.skills,
        interests: apps.interests, availability: apps.availability, motivation: apps.motivation, status: apps.status, createdAt: apps.createdAt,
        hours: sql<number>`(select coalesce(sum(${volunteerRecords.hours}), 0) from ${volunteerRecords} where ${volunteerRecords.userId} = ${users.id})`.mapWith(Number),
      })
      .from(apps)
      .innerJoin(users, eq(users.id, apps.userId))
      .leftJoin(profiles, eq(profiles.userId, users.id))
      .where(where)
      .orderBy(desc(apps.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.$count(apps, where),
    db.select({ id: activities.id, title: activities.title }).from(activities),
  ]);
  const titles = new Map(names.map((a) => [a.id, a.title]));
  return (
    <>
      <PageHeader title="Volunteers" description="Review applications, interests and recorded hours." />
      <div className="mb-4"><FilterTabs label="Filter by status" name="status" value={status} path="/admin/volunteers" options={[["pending", "Pending"], ["approved", "Approved"], ["rejected", "Declined"]]} /></div>
      <DataTable
        caption="Volunteer applications"
        rows={rows}
        empty={<EmptyState title="No applications found">New applications will appear here for review.</EmptyState>}
        columns={[
          { header: "Volunteer", cell: (v) => <><p className="font-semibold">{v.name}</p><p className="break-all text-sm text-muted">{v.email}</p><p className="text-sm text-muted">{[v.phone, v.city].filter(Boolean).join(", ")}</p></> },
          { header: "Interests", cell: (v) => <><p>{v.interests.map((i) => initiativeName(titles.get(i) ?? "")).filter(Boolean).join(", ")}</p><p className="text-sm text-muted">{v.availability}</p>{v.skills && <p className="text-sm text-muted">Skills: {v.skills}</p>}{v.motivation && <p className="mt-1 max-w-sm text-sm">“{v.motivation}”</p>}</> },
          { header: "Hours", cell: (v) => formatQuantity(v.hours) },
          { header: "Status", cell: (v) => <><StatusBadge status={v.status} /><p className="mt-1 text-sm text-muted">{formatDate(v.createdAt)}</p></> },
          { header: "Actions", cell: (v) => (
            <div className="flex flex-wrap gap-1.5 md:justify-end">
              {v.status !== "approved" && <ActionButton url={`/api/volunteer-applications/${v.id}`} body={{ status: "approved" }} variant="primary">Approve</ActionButton>}
              {v.status !== "rejected" && <ActionButton url={`/api/volunteer-applications/${v.id}`} body={{ status: "rejected" }} variant="danger" confirm={{ title: `Decline ${v.name}?`, text: "They will be notified and can apply again.", label: "Decline" }}>{v.status === "approved" ? "Remove approval" : "Decline"}</ActionButton>}
            </div>
          ) },
        ]}
      />
      <Pagination page={page} total={total} pageSize={PAGE_SIZE} params={{ status }} path="/admin/volunteers" />
    </>
  );
}
