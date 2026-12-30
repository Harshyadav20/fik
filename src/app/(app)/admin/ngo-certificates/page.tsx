import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ngoCertificates, ngoProgrammes, ngos } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ActionButton } from "@/components/forms/action-button";
import { DataTable, EmptyState, PageHeader, StatusBadge, buttonClass } from "@/components/ui";
import { formatDate } from "@/lib/time";
export const metadata={title:"NGO certificates"};
export default async function AdminNgoCertificates() {
  await requireAdmin();
  const rows=await db.select({id:ngoCertificates.id,number:ngoCertificates.number,name:ngoCertificates.recipientName,status:ngoCertificates.status,eventTitle:ngoCertificates.eventTitle,eventDate:ngoCertificates.eventDate,ngo:ngos.name}).from(ngoCertificates).innerJoin(ngoProgrammes,eq(ngoCertificates.programmeId,ngoProgrammes.id)).innerJoin(ngos,eq(ngoProgrammes.ngoId,ngos.id)).orderBy(desc(ngoCertificates.createdAt));
  return <>
    <PageHeader title="NGO certificates" description="Review requests from partner NGOs. Approved certificates can be downloaded by the participant." actions={<><a href="/api/certificates/template?variant=ngo" target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>Preview certificate template</a><Link href="/admin/certificates" className={buttonClass("secondary")}>Event certificates</Link></>}/>
    <DataTable caption="NGO certificate requests" rows={rows} empty={<EmptyState title="No requests yet">Requests from NGO managers will appear here after a campaign ends.</EmptyState>} columns={[
      {header:"Participant",cell:c=><><b>{c.name}</b><p className="text-sm text-muted break-all">{c.number}</p></>},
      {header:"Campaign",cell:c=><>{c.eventTitle}<p className="text-sm text-muted">{c.ngo}, {formatDate(c.eventDate)}</p></>},
      {header:"Status",cell:c=><StatusBadge status={c.status}/>},
      {header:"Actions",cell:c=><div className="flex flex-wrap gap-2">{c.status==="approved"?<><a href={`/api/ngo-certificates/${c.id}/download`} className={buttonClass("secondary","sm")}>Download</a><ActionButton url={`/api/ngo-certificates/${c.id}`} body={{status:"revoked"}} variant="danger" confirm={{title:"Revoke this certificate?",text:"The participant can no longer download it.",label:"Revoke"}}>Revoke</ActionButton></>:<ActionButton url={`/api/ngo-certificates/${c.id}`} body={{status:"approved"}} variant="primary" confirm={{title:"Approve this certificate?",text:"The named participant will be able to download it from their account.",label:"Approve"}}>Approve</ActionButton>}</div>}
    ]}/>
  </>;
}
