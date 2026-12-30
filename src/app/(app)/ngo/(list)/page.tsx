import { inArray, sql } from "drizzle-orm";
import { Building2 } from "lucide-react";
import Link from "next/link";
import { Monogram } from "@/components/site/monogram";
import { EmptyState, PageHeader, StatusBadge, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { ngoProgrammes } from "@/db/schema";
import { requirePageUser } from "@/lib/auth";
import { managedNgos, waitingNgos } from "@/lib/ngo";

export const metadata = { title: "NGO workspace" };

export default async function NgoWorkspace() {
  const user = await requirePageUser(undefined, "/ngo");
  const [rows, waiting] = await Promise.all([managedNgos(user), user.role === "super_admin" ? [] : waitingNgos(user.id)]);
  const counts = rows.length ? await db.select({
    ngoId: ngoProgrammes.ngoId,
    open: sql<number>`count(*) filter (where ${ngoProgrammes.status} = 'published' and ${ngoProgrammes.endsAt} > now())::int`,
    drafts: sql<number>`count(*) filter (where ${ngoProgrammes.status} = 'draft')::int`,
  }).from(ngoProgrammes).where(inArray(ngoProgrammes.ngoId, rows.map((r) => r.id))).groupBy(ngoProgrammes.ngoId) : [];
  return (
    <>
      <PageHeader title="NGO workspace" description="Manage campaigns, public updates and certificate requests for your organisation." />
      {waiting.map((ngo) => <p key={ngo.id} role="status" className="mb-5 rounded-xl bg-marigold-tint p-5"><b>{ngo.name}</b> is awaiting approval from EcoCare. You will be able to open its workspace once it is approved.</p>)}
      {rows.length ? (
        <ul className="grid gap-5 lg:grid-cols-2">
          {rows.map((ngo) => {
            const c = counts.find((x) => x.ngoId === ngo.id);
            return (
              <li key={ngo.id} className="card flex min-w-0 flex-col p-5 sm:p-6">
                <div className="flex items-center gap-4"><Monogram name={ngo.name} /><div className="min-w-0"><h2 className="break-words text-xl">{ngo.name}</h2><p className="flex flex-wrap items-center gap-3 text-muted">{ngo.city} {ngo.status !== "active" && <StatusBadge status={ngo.status} />}</p></div></div>
                <dl className="my-5 grid grid-cols-2 divide-x divide-line border-y border-line py-4"><div><dt className="text-sm text-muted">Open campaigns</dt><dd className="text-2xl font-bold tabular-nums">{c?.open ?? 0}</dd></div><div className="pl-5"><dt className="text-sm text-muted">Drafts</dt><dd className="text-2xl font-bold tabular-nums">{c?.drafts ?? 0}</dd></div></dl>
                <Link href={`/ngo/${ngo.id}`} className={buttonClass("primary", "md", "mt-auto self-start")}>Open workspace</Link>
              </li>
            );
          })}
        </ul>
      ) : waiting.length === 0 && <EmptyState icon={Building2} title="No organisation is linked to your account" action={<Link href="/contact" className={buttonClass("secondary")}>Contact EcoCare</Link>}>Ask an EcoCare admin to give {user.email} access, or contact us to register a new organisation.</EmptyState>}
    </>
  );
}
