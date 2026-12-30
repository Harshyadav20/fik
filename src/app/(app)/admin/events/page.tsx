import Link from "next/link";
import { EventTable } from "@/components/app/event-table";
import { EmptyState, PageHeader, buttonClass, FilterTabs } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getManagedEvents } from "@/lib/queries";
import { readFilters, type PageProps } from "@/lib/search-params";

export const metadata = { title: "Events" };

export default async function AdminEventsPage({ searchParams }: PageProps) {
  await requireAdmin();
  const { status } = await readFilters(searchParams, { status: ["draft", "published", "completed", "cancelled"] });
  const rows = await getManagedEvents(undefined, { status });
  return (
    <>
      <PageHeader title="Events" description="Create and publish events, review registrations and record attendance." actions={<Link href="/admin/events/new" className={buttonClass("primary")}>Create event</Link>} />
      <div className="mb-4"><FilterTabs label="Filter by status" name="status" value={status} path="/admin/events" options={[["draft", "Draft"], ["published", "Published"], ["completed", "Completed"], ["cancelled", "Cancelled"]]} /></div>
      <EventTable rows={rows} base="/admin/events" empty={<EmptyState title={status ? "No events with this status" : "No events yet"}>Create an event and publish it to open registration.</EmptyState>} />
    </>
  );
}
