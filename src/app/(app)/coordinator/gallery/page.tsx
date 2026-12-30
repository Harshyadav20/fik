import { desc, eq, inArray } from "drizzle-orm";
import { GalleryManager } from "@/components/app/gallery-manager";
import { EmptyState, PageHeader } from "@/components/ui";
import { db } from "@/db";
import { events, gallery } from "@/db/schema";
import { requireCoordinator } from "@/lib/auth";
import { getManagedEvents } from "@/lib/queries";

export const metadata = { title: "Photos and videos" };

export default async function CoordinatorGalleryPage() {
  const user = await requireCoordinator();
  const mine = await getManagedEvents(user.id);
  const items = await db.query.gallery.findMany({
    where: inArray(gallery.eventId, db.select({ id: events.id }).from(events).where(eq(events.coordinatorId, user.id))),
    with: { event: { columns: { title: true } }, activity: { columns: { title: true } } },
    orderBy: desc(gallery.createdAt),
  });
  return (
    <>
      <PageHeader title="Photos and videos" description="Publish photos and videos from your events to the public gallery." />
      {mine.length === 0 ? <EmptyState title="Create an event first">Photos and videos are linked to the events you manage.</EmptyState> : <GalleryManager items={items} events={mine.map((e) => ({ value: e.id, label: e.title }))} />}
    </>
  );
}
