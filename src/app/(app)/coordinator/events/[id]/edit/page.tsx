import { EventForm } from "@/components/app/event-form";
import { PageHeader } from "@/components/ui";
import { requireCoordinator } from "@/lib/auth";
import { managedEventOr404 } from "@/lib/page-access";
import { activityOptions } from "@/lib/queries";

export const metadata = { title: "Edit event" };

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireCoordinator();
  const event = await managedEventOr404(user, (await params).id);
  const activities = await activityOptions();
  return (
    <>
      <PageHeader title="Edit event" description="People who hold a place are notified if the time or venue changes." />
      <EventForm event={event} activities={activities} returnTo={`/coordinator/events/${event.id}`} />
    </>
  );
}
