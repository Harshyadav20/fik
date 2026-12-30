import { desc } from "drizzle-orm";
import { GalleryManager } from "@/components/app/gallery-manager";
import { PageHeader } from "@/components/ui";
import { db } from "@/db";
import { gallery } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { activityOptions, getManagedEvents } from "@/lib/queries";

export const metadata = { title: "Gallery" };

export default async function AdminGalleryPage() {
  await requireAdmin();
  const [items, events, activities] = await Promise.all([
    db.query.gallery.findMany({ with: { event: { columns: { title: true } }, activity: { columns: { title: true } } }, orderBy: desc(gallery.createdAt), limit: 200 }),
    getManagedEvents(),
    activityOptions(),
  ]);
  return (
    <>
      <PageHeader title="Gallery" description="Manage the photos and videos shown on the website." />
      <GalleryManager items={items} activities={activities} events={events.map((e) => ({ value: e.id, label: e.title }))} />
    </>
  );
}
