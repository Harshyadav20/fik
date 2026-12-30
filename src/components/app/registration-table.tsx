import Link from "next/link";
import type { ReactNode } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { ApiForm } from "@/components/forms/api-form";
import { Field, Select } from "@/components/forms/fields";
import { Modal } from "@/components/modal";
import { DataTable, StatusBadge } from "@/components/ui";
import type { Kind } from "@/lib/constants";
import type { RegistrationDetails } from "@/db/schema";
import { formatDate, formatDateTime } from "@/lib/time";

export type ManagedRegistration = {
  id: string;
  role: "participant" | "volunteer";
  status: "pending" | "approved" | "rejected" | "cancelled";
  details: RegistrationDetails;
  note: string | null;
  createdAt: Date;
  user: { name: string; email: string; profile: { phone: string | null } | null };
  event: { id: string; title: string; startsAt: Date; status: string; activity: { kind: Kind } };
  attendance: { attended: boolean; hours: number } | null;
};

/** Review and attendance controls, shared by event pages and the registration lists. */
export function RegistrationTable({ rows, empty, eventLink }: {
  rows: ManagedRegistration[]; empty: ReactNode;
  /** Path prefix for an event column. Omit it when every row belongs to one event. */
  eventLink?: string;
}) {
  const now = new Date();
  return (
    <DataTable
      caption="Registrations"
      rows={rows}
      empty={empty}
      columns={[
        {
          header: "Person",
          cell: (r) => (
            <>
              <p className="font-semibold">{r.user.name}</p>
              <p className="break-all text-sm text-muted">{r.user.email}</p>
              {r.user.profile?.phone && <p className="text-sm text-muted">{r.user.profile.phone}</p>}
            </>
          ),
        },
        ...(eventLink
          ? [{ header: "Event", cell: (r: ManagedRegistration) => <><Link className="link" href={`${eventLink}/${r.event.id}`}>{r.event.title}</Link><p className="text-sm text-muted">{formatDate(r.event.startsAt)}</p></> }]
          : []),
        {
          header: "Details",
          cell: (r) => (
            <>
              <p>{r.role === "volunteer" ? "Volunteer" : "Participant"}</p>
              {r.details.bloodGroup && <p className="text-sm text-muted">Blood group {r.details.bloodGroup}</p>}
              {r.details.saplings && <p className="text-sm text-muted">{r.details.saplings} sapling{r.details.saplings === 1 ? "" : "s"}</p>}
              {r.note && <p className="max-w-xs text-sm text-muted">“{r.note}”</p>}
              <p className="text-sm text-muted">{formatDateTime(r.createdAt)}</p>
            </>
          ),
        },
        {
          header: "Status",
          cell: (r) => (
            <span className="flex flex-wrap gap-1">
              <StatusBadge status={r.status} />
              {r.attendance && <StatusBadge status={r.attendance.attended ? "present" : "absent"} label={r.attendance.attended ? `Present, ${r.attendance.hours} h` : "Absent"} />}
            </span>
          ),
        },
        {
          header: "Actions",
          cell: (r) => {
            if (r.status === "cancelled" || r.event.status === "cancelled") return null;
            const started = r.event.startsAt <= now;
            const trees = r.event.activity.kind === "tree_distribution";
            return (
              <div className="flex flex-wrap gap-1.5 md:justify-end">
                {!r.attendance && r.status !== "approved" && <ActionButton url={`/api/registrations/${r.id}`} body={{ status: "approved" }} variant="primary">Approve</ActionButton>}
                {!r.attendance && r.status !== "rejected" && (
                  <ActionButton url={`/api/registrations/${r.id}`} body={{ status: "rejected" }} variant="danger" confirm={{ title: `Decline ${r.user.name}?`, text: "They will be notified, and their place will open up for someone else.", label: "Decline" }}>Decline</ActionButton>
                )}
                {r.status === "approved" && started && (
                  <Modal trigger={r.attendance ? "Edit attendance" : "Record attendance"} title={`Attendance: ${r.user.name}`} variant={r.attendance ? "secondary" : "primary"}>
                    <ApiForm action={`/api/registrations/${r.id}/attendance`} method="PUT" submitLabel="Save attendance">
                      <Select label="Attendance" name="attended" required options={[{ value: "true", label: "Present" }, { value: "false", label: "Absent" }]} defaultValue={String(r.attendance?.attended ?? true)} />
                      <Field label="Hours" name="hours" type="number" min={0} max={240} step={0.5} defaultValue={r.attendance?.attended ? r.attendance.hours : ""} hint="Leave blank to use the event's length." />
                      {trees && <Field label="Saplings collected" name="saplings" type="number" min={0} max={100} defaultValue={r.details.saplings ?? ""} hint="Added to the saplings handed out total." />}
                    </ApiForm>
                  </Modal>
                )}
              </div>
            );
          },
        },
      ]}
    />
  );
}
