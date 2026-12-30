import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ngoCertificates } from "@/db/schema";
import { requirePageUser } from "@/lib/auth";
import { DataTable, EmptyState, PageHeader, StatusBadge, buttonClass } from "@/components/ui";
import { formatDate } from "@/lib/time";
export const metadata={title:"NGO certificates"};
export default async function MyNgoCertificates() {
  const user=await requirePageUser(undefined,"/dashboard/ngo-certificates");
  const rows=await db.select().from(ngoCertificates).where(eq(ngoCertificates.userId,user.id)).orderBy(desc(ngoCertificates.createdAt));
  return <>
    <PageHeader title="NGO certificates" description="Certificates for campaigns run by partner NGOs. The NGO requests each one and EcoCare approves it." actions={<Link href="/campaigns" className={buttonClass("secondary")}>Explore campaigns</Link>}/>
    <DataTable caption="My NGO certificates" rows={rows} empty={<EmptyState title="No certificates yet">Take part in a partner campaign, then ask the organiser to request your certificate.</EmptyState>} columns={[
      {header:"Campaign",cell:c=><><b>{c.eventTitle}</b><p className="text-sm text-muted">{formatDate(c.eventDate)}</p></>},
      {header:"Status",cell:c=><StatusBadge status={c.status}/>},
      {header:"Actions",cell:c=>c.status==="approved"?<a href={`/api/ngo-certificates/${c.id}/download`} className={buttonClass("primary","sm")}>Download PDF</a>:<span className="text-sm text-muted">Not available</span>}
    ]}/>
  </>;
}
