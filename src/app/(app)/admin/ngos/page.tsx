import { asc, sql } from "drizzle-orm";
import Link from "next/link";
import { ActionButton } from "@/components/forms/action-button";
import { Modal } from "@/components/modal";
import { NgoForm } from "@/components/ngo/management";
import { DataTable, EmptyState, PageHeader, Section, StatusBadge, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { ngos } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Partner NGOs" };

export default async function AdminNgosPage() {
  await requireAdmin();
  const rows = await db.select({
    id: ngos.id, name: ngos.name, city: ngos.city, status: ngos.status,
    managers: sql<number>`(select count(*)::int from ngo_memberships m where m.ngo_id = ${ngos}."id" and m.is_active)`,
    invited: sql<number>`(select count(*)::int from invitations i where i.ngo_id = ${ngos}."id" and i.accepted_at is null and i.revoked_at is null and i.expires_at > now())`,
    campaigns: sql<number>`(select count(*)::int from ngo_programmes p where p.ngo_id = ${ngos}."id" and p.status <> 'draft')`,
  }).from(ngos).orderBy(asc(ngos.name));
  const pending = rows.filter((r) => r.status === "pending"), others = rows.filter((r) => r.status !== "pending");
  const name = { header: "Organisation", cell: (r: (typeof rows)[number]) => <><Link href={`/admin/ngos/${r.id}`} className="link break-words">{r.name}</Link><p className="text-muted">{r.city}</p></> };
  const managers = { header: "Managers", cell: (r: (typeof rows)[number]) => <>{r.managers}{r.invited > 0 && <span className="text-muted"> and {r.invited} invited</span>}</> };
  return (
    <>
      <PageHeader title="NGO partners" description="Review organisations and control who can manage each one." actions={<><Link href="/admin/ngo-certificates" className={buttonClass("secondary")}>NGO certificates</Link><Modal trigger="Add NGO" title="Add an organisation" variant="primary" size="md"><NgoForm /></Modal></>} />
      {pending.length > 0 && (
        <Section title="Awaiting approval">
          <DataTable caption="Organisations waiting for approval" rows={pending} empty={null} columns={[name, managers, {
            header: "Actions", cell: (r) => <ActionButton url={`/api/ngos/${r.id}`} body={{ status: "active" }} variant="primary" confirm={{ title: `Approve ${r.name}?`, text: "It is listed publicly and its managers can publish campaigns.", label: "Approve" }}>Approve</ActionButton>,
          }]} />
        </Section>
      )}
      <Section title="Organisations">
        <DataTable caption="Partner organisations" rows={others} empty={<EmptyState title="No NGO partners yet">Add an organisation after you have verified its details.</EmptyState>} columns={[
          name, managers, { header: "Campaigns", cell: (r) => r.campaigns }, { header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
          { header: "Actions", cell: (r) => r.status === "active"
            ? <ActionButton url={`/api/ngos/${r.id}`} body={{ status: "inactive" }} variant="danger" confirm={{ title: `Deactivate ${r.name}?`, text: "Its campaigns leave the public site and its managers lose access until you activate it again.", label: "Deactivate" }}>Deactivate</ActionButton>
            : <ActionButton url={`/api/ngos/${r.id}`} body={{ status: "active" }}>Activate</ActionButton> },
        ]} />
      </Section>
    </>
  );
}
