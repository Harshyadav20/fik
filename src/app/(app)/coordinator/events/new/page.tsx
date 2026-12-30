import { EventForm } from "@/components/app/event-form";
import { PageHeader } from "@/components/ui";
import { requireCoordinator } from "@/lib/auth";
import { activityOptions } from "@/lib/queries";

export const metadata = { title: "New event" };

export default async function NewEventPage() {
  await requireCoordinator();
  const activities = await activityOptions();
  return (
    <>
      <PageHeader title="New event" />
      <EventForm activities={activities} returnTo="/coordinator/events" />
    </>
  );
}
