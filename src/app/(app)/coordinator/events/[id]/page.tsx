import { EventManager } from "@/components/app/event-manager";
import { requireCoordinator } from "@/lib/auth";
import { managedEventOr404 } from "@/lib/page-access";

export const metadata = { title: "Manage event" };

export default async function ManageEventPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireCoordinator();
  const event = await managedEventOr404(user, (await params).id);
  return <EventManager eventId={event.id} base="/coordinator/events" isAdmin={false} />;
}
