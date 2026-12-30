import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import type { ReactNode } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { DataTable, StatusBadge } from "@/components/ui";
import { db } from "@/db";
import { registrations } from "@/db/schema";
import { initiativeName } from "@/lib/initiatives";
import { formatRange } from "@/lib/time";

export async function getMyRegistrations(userId: string) {
  const rows = await db.query.registrations.findMany({
    where: eq(registrations.userId, userId),
    with: {
      event: { with: { activity: { columns: { title: true } } } },
      attendance: { columns: { attended: true, hours: true } },
      certificate: { columns: { id: true, status: true } },
    },
    orderBy: desc(registrations.createdAt),
  });
  const now = new Date();
  return rows
    .map((r) => ({ ...r, isUpcoming: r.status !== "cancelled" && r.event.status === "published" && r.event.endsAt > now, hasStarted: r.event.startsAt <= now }))
    .sort((a, b) => a.event.startsAt.getTime() - b.event.startsAt.getTime());
}

type Row = Awaited<ReturnType<typeof getMyRegistrations>>[number];

export function RegistrationList({ rows, empty }: { rows: Row[]; empty: ReactNode }) {
  return (
    <DataTable
      caption="Event registrations"
      rows={rows}
      empty={empty}
      columns={[
        { header: "Event", cell: (r) => <><Link className="link" href={`/events/${r.event.slug}`}>{r.event.title}</Link><p className="text-sm text-muted">{initiativeName(r.event.activity.title)}</p></> },
        { header: "When", cell: (r) => <>{formatRange(r.event.startsAt, r.event.endsAt)}<p className="text-sm text-muted">{r.event.venue}</p></> },
        { header: "Joining as", cell: (r) => (r.role === "volunteer" ? "Volunteer" : "Participant") },
        { header: "Status", cell: (r) => r.event.status === "cancelled" ? <StatusBadge status="cancelled" label="Event cancelled" /> : <StatusBadge status={r.status} /> },
        {
          header: "Actions",
          cell: (r) => r.isUpcoming && !r.hasStarted && r.status !== "rejected" && (
            <ActionButton url={`/api/registrations/${r.id}`} body={{ status: "cancelled" }} variant="danger" confirm={{ title: "Cancel your registration?", text: `Your place at ${r.event.title} will be offered to someone else.`, label: "Cancel registration" }}>
              Cancel
            </ActionButton>
          ),
        },
      ]}
    />
  );
}
