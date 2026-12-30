import { desc, sql } from "drizzle-orm";
import { ActionButton } from "@/components/forms/action-button";
import { EmptyState, PageHeader, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { PAGE_SIZE } from "@/lib/constants";
import { readFilters, type PageProps } from "@/lib/search-params";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Messages" };

export default async function MessagesPage({ searchParams }: PageProps) {
  await requireAdmin();
  const { page } = await readFilters(searchParams);
  const [rows, total] = await Promise.all([
    db.select().from(contactMessages).orderBy(sql`${contactMessages.handledAt} is not null`, desc(contactMessages.createdAt)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    db.$count(contactMessages),
  ]);
  return (
    <>
      <PageHeader title="Messages" description="Enquiries from the contact page. Open messages are listed first." />
      {rows.length === 0 ? <EmptyState title="Your inbox is clear">Messages sent from the contact page will appear here.</EmptyState> : (
        <ul className="space-y-4">
          {rows.map((m) => (
            <li key={m.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h2 className="text-lg">{m.subject}</h2><p className="text-sm text-muted">{m.name}, {m.email}, {formatDateTime(m.createdAt)}</p></div>
                {m.handledAt && <StatusBadge status="approved" label="Handled" />}
              </div>
              <p className="mt-3 max-w-3xl whitespace-pre-line break-words">{m.message}</p>
              <div className="mt-4 flex gap-2">
                <a className={buttonClass("primary", "sm")} href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}>Reply by email</a>
                <ActionButton url={`/api/contact/${m.id}`} body={{ handled: !m.handledAt }}>{m.handledAt ? "Reopen" : "Mark handled"}</ActionButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} total={total} pageSize={PAGE_SIZE} params={{}} path="/admin/messages" />
    </>
  );
}
