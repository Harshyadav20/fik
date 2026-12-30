import Link from "next/link";
import type { ReactNode } from "react";
import { DataTable, StatusBadge } from "@/components/ui";
import type { EventCardData } from "@/lib/queries";
import { formatRange } from "@/lib/time";

export function EventTable({ rows, base, empty }: { rows: EventCardData[]; base: string; empty: ReactNode }) {
  return (
    <DataTable
      caption="Events"
      rows={rows}
      empty={empty}
      columns={[
        { header: "Event", cell: (e) => <><Link className="link" href={`${base}/${e.id}`}>{e.title}</Link><p className="text-sm text-muted">{e.activityTitle}</p></> },
        { header: "When", cell: (e) => <>{formatRange(e.startsAt, e.endsAt)}<p className="text-sm text-muted">{e.venue}</p></> },
        { header: "Places", cell: (e) => <span className="whitespace-nowrap tabular-nums">{e.taken} / {e.capacity}</span> },
        { header: "Status", cell: (e) => <StatusBadge status={e.status} /> },
      ]}
    />
  );
}
