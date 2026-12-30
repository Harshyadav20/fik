import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { CalendarSearch, ExternalLink, MapPin } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Monogram } from "@/components/site/monogram";
import { OpportunityRow, fromCampaign } from "@/components/site/opportunity";
import { Breadcrumb } from "@/components/site/photo-hero";
import { EmptyState, Paragraphs, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { ngos } from "@/db/schema";
import { listPublicProgrammes, publicNgoPredicate } from "@/lib/ngo";

type Props = { params: Promise<{ slug: string }> };
const getNgo = cache(async (slug: string) => (await db.select().from(ngos).where(and(publicNgoPredicate, eq(ngos.slug, slug))).limit(1))[0]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ngo = await getNgo((await params).slug);
  return ngo ? { title: ngo.name, description: ngo.summary.slice(0, 160) } : {};
}

export default async function NgoProfile({ params }: Props) {
  const ngo = await getNgo((await params).slug);
  if (!ngo) notFound();
  const [open, past] = await Promise.all([listPublicProgrammes({ ngoId: ngo.id, when: "open" }), listPublicProgrammes({ ngoId: ngo.id, when: "past" })]);
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="wrap py-8 sm:py-12">
          <Breadcrumb items={[["/ngos", "NGO partners"]]} />
          <div className="flex flex-wrap items-center gap-5">
            <Monogram name={ngo.name} large />
            <div className="min-w-0 flex-1 basis-72"><h1 className="title break-words">{ngo.name}</h1><p className="mt-2 flex items-center gap-2 text-lg text-muted"><MapPin className="size-5" aria-hidden="true" />{ngo.city}</p></div>
            {ngo.website && <a href={ngo.website} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary")}>Visit website <ExternalLink className="size-4" aria-hidden="true" /></a>}
          </div>
        </div>
      </header>
      <div className="wrap grid gap-x-16 gap-y-12 py-12 sm:py-16 lg:grid-cols-[20rem_1fr] lg:items-start">
        <section><h2 className="mb-3 text-xl">About</h2><Paragraphs text={ngo.summary} className="break-words text-ink-soft" /></section>
        <div className="min-w-0 space-y-14">
          <section>
            <h2 className="heading mb-5">Open campaigns</h2>
            {open.length ? <ul className="space-y-4">{open.map((r) => <li key={r.programme.id}><OpportunityRow item={fromCampaign(r)} /></li>)}</ul> : <EmptyState icon={CalendarSearch} title="No open campaigns at the moment" action={<Link href="/campaigns" className={buttonClass("secondary")}>Browse all campaigns</Link>}>New campaigns from {ngo.name} will be listed here.</EmptyState>}
          </section>
          {past.length > 0 && <section><h2 className="heading mb-5">Past campaigns</h2><ul className="space-y-4">{past.map((r) => <li key={r.programme.id}><OpportunityRow item={fromCampaign(r)} /></li>)}</ul></section>}
        </div>
      </div>
    </>
  );
}
