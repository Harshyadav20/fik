import clsx from "clsx";
import Link from "next/link";
import { ActionButton } from "@/components/forms/action-button";
import { EmptyState } from "@/components/ui";
import type { notifications } from "@/db/schema";
import { formatDateTime } from "@/lib/time";

export function NotificationList({ items }: { items: (typeof notifications.$inferSelect)[] }) {
  if (items.length === 0) return <EmptyState title="You are all caught up">Updates about your events and certificates will appear here.</EmptyState>;
  return (
    <ul className="card divide-y divide-line">
      {items.map((n) => (
        <li key={n.id} className={clsx("flex items-start justify-between gap-4 px-4 py-3.5 first:rounded-t-2xl last:rounded-b-2xl", !n.readAt && "bg-tint")}>
          <div className="min-w-0">
            <p className="font-semibold">{!n.readAt && <span className="sr-only">Unread: </span>}{n.link ? <Link className="hover:underline" href={n.link}>{n.title}</Link> : n.title}</p>
            <p className="text-[0.95rem]">{n.body}</p>
            <p className="mt-0.5 text-sm text-muted">{formatDateTime(n.createdAt)}</p>
          </div>
          {!n.readAt && <ActionButton url="/api/notifications" body={{ id: n.id }} variant="ghost">Mark read</ActionButton>}
        </li>
      ))}
    </ul>
  );
}
