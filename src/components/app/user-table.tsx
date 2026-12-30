import { and, desc, eq, ilike, or } from "drizzle-orm";
import type { ReactNode } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { ApiForm } from "@/components/forms/api-form";
import { Field, Select } from "@/components/forms/fields";
import { Modal } from "@/components/modal";
import { DataTable, StatusBadge } from "@/components/ui";
import { db } from "@/db";
import { profiles, users, type Role } from "@/db/schema";
import { PAGE_SIZE, ROLE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/time";

const ROLE_OPTIONS = (Object.keys(ROLE_LABELS) as Role[]).map((r) => ({ value: r, label: ROLE_LABELS[r] }));

export async function getUsers({ q, role, page }: { q?: string; role?: Role; page: number }) {
  const where = and(role ? eq(users.role, role) : undefined, q ? or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`)) : undefined);
  const [rows, total] = await Promise.all([
    db
      .select({ id: users.id, name: users.name, email: users.email, role: users.role, isActive: users.isActive, createdAt: users.createdAt, lastLoginAt: users.lastLoginAt, phone: profiles.phone, city: profiles.city })
      .from(users)
      .leftJoin(profiles, eq(profiles.userId, users.id))
      .where(where)
      .orderBy(desc(users.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.$count(users, where),
  ]);
  return { rows, total };
}

export function NewUserButton({ role = "volunteer" }: { role?: Role }) {
  return (
    <Modal trigger={role === "coordinator" ? "Add coordinator" : "Add user"} title={role === "coordinator" ? "Add a coordinator" : "Add a user"} variant="primary" size="md">
      <ApiForm action="/api/users" submitLabel="Create account">
        <Field label="Full name" name="name" required minLength={2} maxLength={100} />
        <Field label="Email" name="email" type="email" required />
        <Field label="Phone" name="phone" type="tel" />
        <Select label="Role" name="role" required options={ROLE_OPTIONS} defaultValue={role} />
        <p className="text-sm text-muted">You will get a one-time link to send them, so they can choose their own password.</p>
      </ApiForm>
    </Modal>
  );
}

type Row = Awaited<ReturnType<typeof getUsers>>["rows"][number];

export function UserTable({ rows, currentUserId, empty }: { rows: Row[]; currentUserId: string; empty: ReactNode }) {
  return (
    <DataTable
      caption="Users"
      rows={rows}
      empty={empty}
      columns={[
        { header: "Person", cell: (u) => <><p className="font-semibold">{u.name}</p><p className="break-all text-sm text-muted">{u.email}</p>{u.phone && <p className="text-sm text-muted">{u.phone}</p>}</> },
        { header: "Role", cell: (u) => ROLE_LABELS[u.role] },
        { header: "Status", cell: (u) => <StatusBadge status={u.isActive ? "active" : "inactive"} /> },
        { header: "Joined", cell: (u) => <>{formatDate(u.createdAt)}<p className="text-sm text-muted">{u.lastLoginAt ? `Last sign-in ${formatDate(u.lastLoginAt)}` : "Never signed in"}</p></> },
        {
          header: "Actions",
          cell: (u) => u.id === currentUserId ? <span className="text-sm text-muted">This is you</span> : (
            <div className="flex flex-wrap gap-1.5 md:justify-end">
              <Modal trigger="Change role" title={`Role for ${u.name}`}>
                <ApiForm action={`/api/users/${u.id}`} method="PATCH" submitLabel="Save role">
                  <Select label="Role" name="role" required options={ROLE_OPTIONS} defaultValue={u.role} hint="Super admins can manage everything, including other admins." />
                </ApiForm>
              </Modal>
              {u.role !== "super_admin" && u.isActive && (
                <ActionButton url={`/api/users/${u.id}/reset-link`} method="POST" confirm={{ title: "Create a password link?", text: `Anyone with this link can set a new password for ${u.name}. Send it to them privately.`, label: "Create link" }}>Password link</ActionButton>
              )}
              {u.isActive
                ? <ActionButton url={`/api/users/${u.id}`} body={{ isActive: false }} variant="danger" confirm={{ title: `Deactivate ${u.name}?`, text: "They will be signed out and unable to sign in. Their records are kept, and you can reactivate them.", label: "Deactivate" }}>Deactivate</ActionButton>
                : <ActionButton url={`/api/users/${u.id}`} body={{ isActive: true }}>Reactivate</ActionButton>}
            </div>
          ),
        },
      ]}
    />
  );
}
