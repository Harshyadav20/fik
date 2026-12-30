import Link from "next/link";
import { EventTable } from "@/components/app/event-table";
import { EmptyState, PageHeader, buttonClass } from "@/components/ui";
import { requireCoordinator } from "@/lib/auth";
import { getManagedEvents } from "@/lib/queries";

export const metadata = { title: "Assigned events" };

export default async function CoordinatorEventsPage() {
  const user = await requireCoordinator();
  const rows = await getManagedEvents(user.id);
  return (
    <>
      <PageHeader title="Assigned events" description="Events you created or have been assigned to run." actions={<Link href="/coordinator/events/new" className={buttonClass("primary")}>Create event</Link>} />
      <EventTable rows={rows} base="/coordinator/events" empty={<EmptyState title="No events yet">Create an event, or ask an admin to assign one to you.</EmptyState>} />
    </>
  );
}
