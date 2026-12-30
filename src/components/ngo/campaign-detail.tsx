import { Camera, MapPin } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CAMPAIGN_IMAGES } from "@/components/site/icons";
import { DateTile, PhaseBadge } from "@/components/site/opportunity";
import { PhotoHero } from "@/components/site/photo-hero";
import { EmptyState, Paragraphs, buttonClass } from "@/components/ui";
import { CAMPAIGNS, campaignPath, campaignPhase, type CampaignKind } from "@/lib/campaigns";
import { getPublicProgramme, listProgrammeUpdates } from "@/lib/ngo";
import { formatDateTime, formatLongDate, formatTime } from "@/lib/time";

import { LiveRefresh } from "./live-refresh";

const getCampaign = cache(getPublicProgramme);

export async function campaignMetadata(id: string, kind?: CampaignKind) {
  const row = await getCampaign(id, kind);
  return row ? { title: row.programme.title, description: row.programme.description.slice(0, 160), alternates: { canonical: campaignPath(id) } } : {};
}

export async function CampaignDetail({ id, kind }: { id: string; kind?: CampaignKind }) {
  const row = await getCampaign(id, kind);
  if (!row) notFound();
  const { programme: p, ngo } = row;
  const updates = await listProgrammeUpdates(id);
  const phase = campaignPhase(p);
  const category = CAMPAIGNS[p.kind];
  const sameDay = formatLongDate(p.startsAt) === formatLongDate(p.endsAt);
  return (
    <article>
      <PhotoHero image={updates.find((u) => u.photoUrl)?.photoUrl ?? CAMPAIGN_IMAGES[p.kind]} title={p.title} trail={[["/campaigns", "Campaigns"], [`/campaigns?kind=${p.kind}`, category.label]]}>
        <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-lg"><PhaseBadge phase={phase} /> <span>Organised by <Link href={`/ngos/${ngo.slug}`} className="link">{ngo.name}</Link></span></p>
      </PhotoHero>

      <div className="wrap grid gap-x-16 gap-y-10 py-12 sm:py-16 lg:grid-cols-[1fr_24rem] lg:items-start">
        <aside className="card overflow-hidden lg:sticky lg:top-28 lg:order-last" aria-label="Date and location">
          <div className="flex gap-4 p-5">
            <DateTile date={p.startsAt} />
            <div><h2 className="text-lg">{formatLongDate(p.startsAt)}</h2><p className="text-muted">{sameDay ? `${formatTime(p.startsAt)} to ${formatTime(p.endsAt)}` : `${formatTime(p.startsAt)}, until ${formatLongDate(p.endsAt)}, ${formatTime(p.endsAt)}`}</p></div>
          </div>
          <div className="border-t border-line p-5">
            <p className="flex gap-3"><MapPin className="mt-1 size-5 shrink-0 text-brand" aria-hidden="true" /><span className="min-w-0 break-words"><b className="block">{p.venue}</b><span className="text-muted">{p.address}, {p.city}</span></span></p>
            {p.mapUrl && phase !== "cancelled" && <a href={p.mapUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "md", "mt-5 w-full")}>Get directions</a>}
            <p className="mt-4 text-sm text-muted">{phase === "upcoming" || phase === "live" ? "The organiser does not take registrations through EcoCare. Check the details on this page before you travel." : "This campaign is no longer open."}</p>
          </div>
        </aside>
        <div className="min-w-0 space-y-12">
          {phase === "cancelled" && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 font-semibold text-red-800">This campaign has been cancelled. Please do not travel to the venue.</p>}
          {phase === "ended" && <p className="rounded-xl bg-sand p-5">This campaign has ended. The organiser has not marked it as completed yet.</p>}
          <section><h2 className="mb-3 text-2xl">About this campaign</h2><Paragraphs text={p.description} className="max-w-2xl break-words text-lg text-ink-soft" /></section>
          {p.accepts && <section className="rounded-2xl bg-tint p-6 sm:p-7"><h2 className="mb-2 text-xl">{category.guidance}</h2><p className="max-w-2xl whitespace-pre-wrap break-words">{p.accepts}</p></section>}
          <section aria-labelledby="updates">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 id="updates" className="text-2xl">Updates and photos</h2><LiveRefresh automatic={p.status === "published"} /></div>
            {updates.length === 0 ? <EmptyState icon={Camera} title="No updates yet">{ngo.name} can post news and photos here before, during and after the campaign.</EmptyState> : (
              <ol className="space-y-5">
                {updates.map((u) => (
                  <li key={u.id} className="card overflow-hidden">
                    {u.photoUrl && <img src={u.photoUrl} alt={`Photo from ${ngo.name}: ${u.text.slice(0, 80)}`} className="max-h-[34rem] w-full object-cover" loading="lazy" />}
                    <div className="p-5"><p className="whitespace-pre-wrap break-words text-lg">{u.text}</p><p className="mt-2 text-sm text-muted">{ngo.name}, <time dateTime={u.createdAt.toISOString()}>{formatDateTime(u.createdAt)}</time></p></div>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <Link href={`/campaigns?city=${encodeURIComponent(p.city)}`} className={buttonClass("secondary")}>More campaigns in {p.city}</Link>
        </div>
      </div>
    </article>
  );
}
