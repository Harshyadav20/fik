import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { Download } from "lucide-react";
import { EmptyState, PageHeader, StatusBadge, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { certificates } from "@/db/schema";
import { requirePageUser } from "@/lib/auth";
import { formatDate } from "@/lib/time";

export const metadata = { title: "Certificates" };

export default async function CertificatesPage() {
  const user = await requirePageUser();
  const rows = await db.select().from(certificates).where(and(eq(certificates.userId, user.id))).orderBy(desc(certificates.createdAt));
  const visible = rows.filter((c) => c.status !== "revoked");
  return (
    <>
      <PageHeader title="Certificates" description="Download certificates for events you attended, once an admin has approved them." actions={<Link href="/dashboard/ngo-certificates" className={buttonClass("secondary")}>NGO certificates</Link>} />
      {visible.length === 0 ? <EmptyState title="No certificates yet">After you attend an event, your coordinator can request a certificate for you.</EmptyState> : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {visible.map((c) => (
            <li key={c.id} className="card flex flex-col items-start gap-1 p-5">
              <h2 className="text-lg">{c.eventTitle}</h2>
              <p className="text-muted">{formatDate(c.eventDate)}</p>
              <p className="text-sm text-muted">No. {c.number}</p>
              <div className="mt-3">
                {c.status === "approved"
                  ? <a href={`/api/certificates/${c.id}/download`} className={buttonClass("primary", "sm")}><Download className="size-4" aria-hidden="true" />Download PDF</a>
                  : <StatusBadge status="pending" label="Waiting for approval" />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
