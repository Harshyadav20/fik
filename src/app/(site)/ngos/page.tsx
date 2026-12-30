import { asc, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { Building2 } from "lucide-react";
import Link from "next/link";
import { Monogram } from "@/components/site/monogram";
import { PageIntro } from "@/components/site/page-intro";
import { EmptyState, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { ngos } from "@/db/schema";
import { publicNgoPredicate } from "@/lib/ngo";

export const metadata: Metadata = { title: "NGO partners" };

export default async function NgoDirectory() {
  const rows = await db.select({
    id: ngos.id, slug: ngos.slug, name: ngos.name, city: ngos.city, summary: ngos.summary,
    open: sql<number>`(select count(*)::int from ngo_programmes p where p.ngo_id = ${ngos}."id" and p.status = 'published' and p.ends_at > now())`,
  }).from(ngos).where(publicNgoPredicate).orderBy(asc(ngos.name)).limit(100);
  return (
    <>
      <PageIntro title="Meet our NGO partners" image="/images/v3/ngo-partners.jpg" alt="An NGO team planning around a map" actions={<Link href="/contact" className={buttonClass("primary", "lg")}>Become a partner</Link>}>
        Local organisations that EcoCare has reviewed and approved. Learn what they do and find a campaign you can support.
      </PageIntro>
      <div className="wrap pb-20">
        {rows.length ? (
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {rows.map((ngo) => (
              <li key={ngo.id} className="card group relative flex min-w-0 flex-col p-5 transition-shadow duration-300 hover:shadow-lift sm:p-6">
                <div className="flex items-center gap-4">
                  <Monogram name={ngo.name} />
                  <div className="min-w-0"><h2 className="break-words text-lg"><Link href={`/ngos/${ngo.slug}`} className="after:absolute after:inset-0 after:rounded-2xl group-hover:text-brand">{ngo.name}</Link></h2><p className="text-muted">{ngo.city}</p></div>
                </div>
                <p className="mt-4 line-clamp-3 break-words text-muted">{ngo.summary}</p>
                <p className="mt-auto pt-5">{ngo.open > 0 ? <span className="font-semibold text-brand"><b className="font-semibold">{ngo.open}</b> open {ngo.open === 1 ? "campaign" : "campaigns"}</span> : <span className="text-muted">No open campaigns</span>}</p>
              </li>
            ))}
          </ul>
        ) : <EmptyState icon={Building2} title="No partners listed yet" action={<Link href="/events" className={buttonClass("secondary")}>Browse EcoCare events</Link>}>Approved organisations will be listed here with their profile and campaigns.</EmptyState>}
        <section className="mt-16 grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.6fr]">
          <h2 className="heading">How partnership works</h2>
          <ol className="divide-y divide-line border-y border-line">
            {[
              ["Tell us about your organisation", "Send us your registration details, location and the work you do."],
              ["We review and approve", "An EcoCare admin checks the details before your profile is published."],
              ["Your team manages its own campaigns", "Invited managers get a private account to publish dates, updates and photos."],
            ].map(([t, d], i) => <li key={t} className="flex gap-5 py-5"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-tint font-bold text-brand" aria-hidden="true">{i + 1}</span><div><h3 className="text-lg">{t}</h3><p className="mt-0.5 text-muted">{d}</p></div></li>)}
          </ol>
        </section>
      </div>
    </>
  );
}
