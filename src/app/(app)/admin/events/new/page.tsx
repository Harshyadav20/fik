import { EventForm } from "@/components/app/event-form";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { activityOptions, coordinatorOptions } from "@/lib/queries";

export const metadata = { title: "New event" };

export default async function NewEventPage() {
  await requireAdmin();
  const [activities, coordinators] = await Promise.all([activityOptions(), coordinatorOptions()]);
  return (
    <>
      <PageHeader title="New event" />
      <EventForm activities={activities} coordinators={coordinators} returnTo="/admin/events" />
    </>
  );
}
