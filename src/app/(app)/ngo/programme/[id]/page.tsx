import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ApiError } from "@/lib/api";
import { db } from "@/db";
import { ngoCertificates } from "@/db/schema";
import { requirePageUser } from "@/lib/auth";
import { getManagedProgramme, listProgrammeUpdates } from "@/lib/ngo";
import { CAMPAIGNS, campaignPath, campaignPhase } from "@/lib/campaigns";
import { PhaseBadge } from "@/components/site/opportunity";
import { formatDateTime, formatRange } from "@/lib/time";
import { ActionButton } from "@/components/forms/action-button";
import { CertificateRequestForm, LiveUpdateForm, StatusControls } from "@/components/ngo/management";
import { PageHeader, Section, StatusBadge, DataTable, EmptyState, buttonClass } from "@/components/ui";
export const metadata={title:"Manage campaign"};
export default async function NgoProgramme({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  if(!z.uuid().safeParse(id).success) notFound();
  const user=await requirePageUser(undefined,`/ngo/programme/${id}`);
  let programme;
  try { programme=await getManagedProgramme(user,id); } catch(e) { if(e instanceof ApiError) notFound(); throw e; }
  const [updates,certificates]=await Promise.all([listProgrammeUpdates(id),db.select({id:ngoCertificates.id, status:ngoCertificates.status, recipientName:ngoCertificates.recipientName, number:ngoCertificates.number}).from(ngoCertificates).where(eq(ngoCertificates.programmeId,id)).orderBy(desc(ngoCertificates.createdAt))]);
  return <>
    <PageHeader title={programme.title} description={<>{programme.venue}, {programme.city}, {formatRange(programme.startsAt,programme.endsAt)}</>} actions={<><Link href={`/ngo/${programme.ngoId}`} className={buttonClass("ghost")}>All campaigns</Link>{programme.status!=="draft"&&<Link href={campaignPath(id)} className={buttonClass("secondary")}>Public page</Link>}</>}/>
    <div className="mb-6 flex flex-wrap items-center gap-3"><PhaseBadge phase={campaignPhase(programme)}/><span className="text-muted">{CAMPAIGNS[programme.kind].label}</span><StatusControls programme={programme}/></div>
    {(programme.status==="published"||programme.status==="completed")&&<Section title="Post an update" description="Updates are published on the campaign page immediately."><div className="card max-w-2xl p-5 sm:p-7"><LiveUpdateForm programmeId={id}/></div></Section>}
    <Section title="Updates">
      {updates.length===0?<EmptyState title="No updates yet">Share news or a photo so visitors can follow the campaign.</EmptyState>:<div className="grid gap-4 md:grid-cols-2">{updates.map(u=><article key={u.id} className="card overflow-hidden">
        {u.photoUrl&&<img src={u.photoUrl} alt="Photo posted with this update" className="aspect-video w-full object-cover"/>}
        <div className="p-5"><p className="text-muted">{formatDateTime(u.createdAt)}</p><p className="mt-2 whitespace-pre-wrap break-words">{u.text}</p>
          <div className="mt-4"><ActionButton url={`/api/ngo-programmes/${id}/updates/${u.id}`} method="DELETE" variant="danger" confirm={{title:"Remove this update?",text:"It will no longer be shown publicly.",label:"Remove"}}>Remove</ActionButton></div>
        </div></article>)}</div>}
    </Section>
    <Section title="Participant certificates" description="Request certificates for people who took part. An EcoCare admin approves each one.">
      {programme.status==="completed"&&<div className="card mb-4 max-w-xl p-6"><CertificateRequestForm programmeId={id}/></div>}
      {certificates.length===0?<EmptyState title="No certificate requests yet">You can request certificates after the campaign is marked completed.</EmptyState>:<DataTable caption="Certificate requests" rows={certificates} empty={null} columns={[
      {header:"Participant",cell:c=><><b>{c.recipientName}</b><p className="text-muted">{c.number}</p></>},{header:"Status",cell:c=><StatusBadge status={c.status}/>}
      ]}/>}
    </Section>
  </>;
}
