import Link from "next/link";
import { getMyRegistrations } from "@/components/app/my-registrations";
import { DataTable, EmptyState, PageHeader, StatGrid, StatusBadge, buttonClass } from "@/components/ui";
import { initiativeName } from "@/lib/initiatives";
import { requirePageUser } from "@/lib/auth";
import { formatQuantity } from "@/lib/constants";
import { formatDate } from "@/lib/time";

export const metadata = { title: "Participation history" };

export default async function HistoryPage() {
  const user = await requirePageUser();
  const past = (await getMyRegistrations(user.id)).filter((r) => !r.isUpcoming).reverse();
  const attended = past.filter((r) => r.attendance?.attended);
  return (
    <>
      <PageHeader title="Participation history" description="Your past events, attendance and recorded hours." />
      {past.length > 0 && (
        <div className="mb-8"><StatGrid items={[
          { label: "Events attended", value: attended.length },
          { label: "Hours recorded", value: formatQuantity(attended.reduce((t, r) => t + (r.attendance?.hours ?? 0), 0)) },
        ]} /></div>
      )}
      <DataTable
        caption="Past events"
        rows={past}
        empty={<EmptyState title="No history yet" action={<Link href="/events" className={buttonClass("secondary")}>Find an event</Link>}>Events will be listed here after they take place.</EmptyState>}
        columns={[
          { header: "Event", cell: (r) => <><Link className="link" href={`/events/${r.event.slug}`}>{r.event.title}</Link><p className="text-sm text-muted">{initiativeName(r.event.activity.title)}</p></> },
          { header: "Date", cell: (r) => formatDate(r.event.startsAt) },
          { header: "Joined as", cell: (r) => (r.role === "volunteer" ? "Volunteer" : "Participant") },
          { header: "Attendance", cell: (r) => r.attendance ? <StatusBadge status={r.attendance.attended ? "present" : "absent"} /> : r.event.status === "cancelled" ? <StatusBadge status="cancelled" label="Event cancelled" /> : r.status !== "approved" ? <StatusBadge status={r.status} /> : <span className="text-muted">Not recorded yet</span> },
          { header: "Hours", cell: (r) => (r.attendance?.attended ? formatQuantity(r.attendance.hours) : "–") },
        ]}
      />
    </>
  );
}
