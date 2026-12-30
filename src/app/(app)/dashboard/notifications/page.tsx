import { desc, eq } from "drizzle-orm";
import { NotificationList } from "@/components/app/notification-list";
import { ActionButton } from "@/components/forms/action-button";
import { PageHeader } from "@/components/ui";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { requirePageUser } from "@/lib/auth";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requirePageUser();
  const items = await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(100);
  return (
    <>
      <PageHeader title="Notifications" actions={items.some((n) => !n.readAt) && <ActionButton url="/api/notifications" body={{}} size="md">Mark all read</ActionButton>} />
      <NotificationList items={items} />
    </>
  );
}
