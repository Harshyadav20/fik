import { desc, eq, sql } from "drizzle-orm";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Modal } from "@/components/modal";
import { PhaseBadge } from "@/components/site/opportunity";
import { ProgrammeForm } from "@/components/ngo/management";
import { DataTable, EmptyState, PageHeader, Section, StatGrid, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { ngoProgrammes } from "@/db/schema";
import { ApiError } from "@/lib/api";
import { requirePageUser } from "@/lib/auth";
import { CAMPAIGNS, campaignPath, campaignPhase } from "@/lib/campaigns";
import { requireManagedNgo } from "@/lib/ngo";
import { formatRange } from "@/lib/time";

export const metadata = { title: "NGO campaigns" };

export default async function NgoCampaigns({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const user = await requirePageUser(undefined, `/ngo/${id}`);
  let ngo;
  try { ngo = await requireManagedNgo(user, id); } catch (e) { if (e instanceof ApiError) notFound(); throw e; }
  const rows = (await db.select({
    p: ngoProgrammes, updates: sql<number>`(select count(*)::int from ngo_programme_updates u where u.programme_id = ${ngoProgrammes}."id")`,
  }).from(ngoProgrammes).where(eq(ngoProgrammes.ngoId, id)).orderBy(desc(ngoProgrammes.startsAt))).map(({ p, updates }) => ({ ...p, updates, phase: campaignPhase(p) }));
  const count = (...phases: string[]) => rows.filter((r) => phases.includes(r.phase)).length;
  const toClose = rows.filter((r) => r.phase === "ended");
  const add = (variant: "primary" | "secondary") => <Modal trigger="Create campaign" title="Create a campaign" variant={variant} size="md"><ProgrammeForm ngoId={id} /></Modal>;
  return (
    <>
      <PageHeader title={ngo.name} description="Campaigns, public updates and certificates for this organisation." actions={<>{ngo.status === "active" && <Link className={buttonClass("secondary")} href={`/ngos/${ngo.slug}`}>Public profile</Link>}{ngo.status === "active" && add("primary")}</>} />
      {ngo.status !== "active" && <p role="status" className="mb-6 rounded-xl bg-marigold-tint p-5">This organisation is {ngo.status === "pending" ? "waiting for approval" : "deactivated"}, so nothing is public and new campaigns cannot be added.</p>}
      <div className="mb-9"><StatGrid items={[
        { label: "Open or upcoming", value: count("live", "upcoming") }, { label: "Drafts", value: count("draft") },
        { label: "Completed", value: count("completed") }, { label: "Public updates", value: rows.reduce((t, r) => t + r.updates, 0) },
      ]} /></div>
      {toClose.length > 0 && (
        <Section title="Ready to complete" description="These campaigns have ended. Post a final update, then mark them completed to request certificates.">
          <ul className="card divide-y divide-line">{toClose.map((r) => <li key={r.id}><Link href={`/ngo/programme/${r.id}`} className="flex min-h-14 items-center justify-between gap-4 px-5 font-semibold hover:text-brand">{r.title}<ChevronRight className="size-5 text-muted" aria-hidden="true" /></Link></li>)}</ul>
        </Section>
      )}
      <Section title="Campaigns">
        <DataTable caption="Campaigns" rows={rows} empty={<EmptyState title="No campaigns yet" action={ngo.status === "active" ? add("secondary") : undefined}>Create your first campaign. You can save it as a private draft before publishing.</EmptyState>} columns={[
          { header: "Campaign", cell: (r) => <><Link href={`/ngo/programme/${r.id}`} className="link break-words">{r.title}</Link><p className="text-muted">{CAMPAIGNS[r.kind].label}</p></> },
          { header: "When", cell: (r) => <>{formatRange(r.startsAt, r.endsAt)}<p className="text-muted">{r.venue}, {r.city}</p></> },
          { header: "Updates", cell: (r) => r.updates },
          { header: "Status", cell: (r) => <PhaseBadge phase={r.phase} /> },
          { header: "Actions", cell: (r) => r.status !== "draft" && ngo.status === "active" && <Link href={campaignPath(r.id)} className={buttonClass("secondary", "sm")}>Public page</Link> },
        ]} />
      </Section>
    </>
  );
}
