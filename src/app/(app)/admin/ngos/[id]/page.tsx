import { and, asc, desc, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionButton } from "@/components/forms/action-button";
import { ApiForm } from "@/components/forms/api-form";
import { Field } from "@/components/forms/fields";
import { Modal } from "@/components/modal";
import { NgoForm } from "@/components/ngo/management";
import { DataTable, EmptyState, PageHeader, Section, StatusBadge, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { invitations, ngoMemberships, ngos, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/time";

export const metadata = { title: "Manage NGO" };

export default async function AdminNgoDetails({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [ngo] = await db.select().from(ngos).where(eq(ngos.id, id)).limit(1);
  if (!ngo) notFound();
  const [members, invited] = await Promise.all([
    db.select({ id: ngoMemberships.id, isActive: ngoMemberships.isActive, accountActive: users.isActive, email: users.email, name: users.name })
      .from(ngoMemberships).innerJoin(users, eq(users.id, ngoMemberships.userId)).where(eq(ngoMemberships.ngoId, id)).orderBy(asc(users.name)),
    db.select({ id: invitations.id, email: invitations.email, expiresAt: invitations.expiresAt })
      .from(invitations).where(and(eq(invitations.ngoId, id), isNull(invitations.acceptedAt), isNull(invitations.revokedAt))).orderBy(desc(invitations.createdAt)),
  ]);
  const now = new Date();
  return (
    <>
      <PageHeader title={ngo.name} description={<>{ngo.city}{ngo.approvedAt && `, approved ${formatDate(ngo.approvedAt)}`}</>} actions={<>
        <Link href={`/ngo/${id}`} className={buttonClass("secondary")}>Open workspace</Link>
        <Modal trigger="Edit" title="Edit organisation" size="md"><NgoForm ngo={ngo} /></Modal>
        {ngo.status === "pending" && <ActionButton url={`/api/ngos/${id}`} body={{ status: "active" }} variant="primary" size="md" confirm={{ title: `Approve ${ngo.name}?`, text: "It is listed publicly and its managers can publish campaigns.", label: "Approve" }}>Approve</ActionButton>}
      </>} />
      {ngo.status !== "active" && <p className="mb-9 flex items-center gap-3"><StatusBadge status={ngo.status} /> {ngo.status === "pending" ? "Private until you approve it. You can already invite its managers." : "Hidden from the public site. Managers cannot open its workspace."}</p>}
      <Section title="Managers" description="Access covers this organisation only. It never changes anyone's EcoCare role or password." actions={
        <Modal trigger="Add manager" title="Add a manager" variant="primary" size="md">
          <ApiForm action={`/api/ngos/${id}/members`} extra={{ isActive: true }} submitLabel="Give access">
            <Field name="email" label="Email" type="email" required hint="Type the exact address. An existing account gets access now. Otherwise you get a private link that works once within 3 days." />
          </ApiForm>
        </Modal>
      }>
        <DataTable caption="NGO managers" rows={members} empty={<EmptyState title="No managers yet">Add the person who will run this organisation&apos;s campaigns.</EmptyState>} columns={[
          { header: "Manager", cell: (m) => <><b className="font-semibold">{m.name}</b><p className="break-all text-muted">{m.email}</p></> },
          { header: "Access", cell: (m) => <StatusBadge status={m.isActive && m.accountActive ? "active" : "revoked"} label={!m.accountActive ? "Account deactivated" : undefined} /> },
          { header: "Actions", cell: (m) => <ActionButton url={`/api/ngos/${id}/members`} method="POST" body={{ email: m.email, isActive: !m.isActive }} variant={m.isActive ? "danger" : "secondary"} confirm={m.isActive ? { title: `Remove ${m.name}'s access?`, text: "They lose this organisation's workspace at once. Their account stays.", label: "Remove access" } : undefined}>{m.isActive ? "Remove access" : "Restore"}</ActionButton> },
        ]} />
      </Section>
      {invited.length > 0 && (
        <Section title="Open invitations" description="Links are shown once and never stored. Make a new one if the first was lost, which cancels the old link.">
          <DataTable caption="Open invitations" rows={invited} empty={null} columns={[
            { header: "Email", cell: (i) => <span className="break-all">{i.email}</span> },
            { header: "Expires", cell: (i) => i.expiresAt > now ? formatDateTime(i.expiresAt) : <StatusBadge status="inactive" label="Expired" /> },
            { header: "Actions", cell: (i) => <div className="flex flex-wrap gap-2">
              <ActionButton url={`/api/ngos/${id}/members`} method="POST" body={{ email: i.email, isActive: true }}>New link</ActionButton>
              <ActionButton url={`/api/ngos/${id}/invitations/${i.id}`} method="DELETE" variant="danger" confirm={{ title: "Cancel this invitation?", text: `The link sent to ${i.email} stops working.`, label: "Cancel invitation" }}>Cancel</ActionButton>
            </div> },
          ]} />
        </Section>
      )}
    </>
  );
}
