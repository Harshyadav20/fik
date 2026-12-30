import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { ActionButton } from "@/components/forms/action-button";
import { DataTable, EmptyState, PageHeader, StatusBadge, buttonClass } from "@/components/ui";
import { initiativeName } from "@/lib/initiatives";
import { db } from "@/db";
import { activities, events } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { KIND_LABELS } from "@/lib/constants";

export const metadata = { title: "Activities" };

export default async function AdminActivitiesPage() {
  await requireAdmin();
  const rows = await db
    .select({ id: activities.id, slug: activities.slug, title: activities.title, kind: activities.kind, isPublished: activities.isPublished, events: db.$count(events, eq(events.activityId, activities.id)) })
    .from(activities)
    .orderBy(asc(activities.sortOrder), asc(activities.title));
  return (
    <>
      <PageHeader title="Initiatives" description="The six areas of work shown on the website, and the events in each." actions={<Link href="/admin/activities/new" className={buttonClass("primary")}>Add initiative</Link>} />
      <DataTable
        caption="Activities"
        rows={rows}
        empty={<EmptyState title="No initiatives yet">Add the first area of work to show on the website.</EmptyState>}
        columns={[
          { header: "Initiative", cell: (a) => <Link className="link" href={`/admin/activities/${a.id}`}>{initiativeName(a.title)}</Link> },
          { header: "Category", cell: (a) => KIND_LABELS[a.kind] },
          { header: "Events", cell: (a) => a.events },
          { header: "Status", cell: (a) => <StatusBadge status={a.isPublished ? "published" : "hidden"} /> },
          { header: "Actions", cell: (a) => (
            <div className="flex flex-wrap gap-1.5 md:justify-end">
              <ActionButton url={`/api/activities/${a.id}`} body={{ isPublished: !a.isPublished }}>{a.isPublished ? "Hide" : "Show"}</ActionButton>
              {a.events === 0 && <ActionButton url={`/api/activities/${a.id}`} method="DELETE" variant="danger" confirm={{ title: `Delete ${a.title}?`, text: "Its page will be removed. This cannot be undone.", label: "Delete" }}>Delete</ActionButton>}
            </div>
          ) },
        ]}
      />
    </>
  );
}
