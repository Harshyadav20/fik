import { EventForm } from "@/components/app/event-form";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { managedEventOr404 } from "@/lib/page-access";
import { activityOptions, coordinatorOptions } from "@/lib/queries";

export const metadata = { title: "Edit event" };

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin();
  const event = await managedEventOr404(user, (await params).id);
  const [activities, coordinators] = await Promise.all([activityOptions(), coordinatorOptions()]);
  return (
    <>
      <PageHeader title="Edit event" description="People who hold a place are notified if the time or venue changes." />
      <EventForm event={event} activities={activities} coordinators={coordinators} returnTo={`/admin/events/${event.id}`} />
    </>
  );
}
