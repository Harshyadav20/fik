import { Building2, Clock, MapPin } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { StatusBadge } from "@/components/ui";
import { CAMPAIGNS, campaignPath, campaignPhase, type CampaignPhase } from "@/lib/campaigns";
import type { PublicCampaign } from "@/lib/ngo";
import type { EventCardData } from "@/lib/queries";
import { dayOf, formatDate, formatTime, monthOf } from "@/lib/time";
import { CAMPAIGN_IMAGES } from "./icons";
import { Photo } from "./photo";

/** EcoCare events and partner campaigns, in the one shape visitors compare them in. */
export type Opportunity = {
  id: string; href: string; title: string; category: string; organiser: string; place: string; when: string;
  startsAt: Date; image: string | null; status: ReactNode;
};

export function PhaseBadge({ phase }: { phase: CampaignPhase }) {
  const [status, label] = ({
    upcoming: ["published", "Upcoming"], live: ["pending", "Happening now"], ended: ["inactive", "Ended"],
    completed: ["completed", "Completed"], cancelled: ["cancelled", "Cancelled"], draft: ["draft", "Draft"],
  } as const)[phase];
  return <StatusBadge status={status} label={label} />;
}

export function fromEvent(e: EventCardData, past = false): Opportunity {
  const left = Math.max(0, e.capacity - e.taken);
  return {
    id: e.id, href: `/events/${e.slug}`, title: e.title, category: e.activityTitle, organiser: "EcoCare Mission", place: `${e.venue}, ${e.location}`,
    when: past ? formatDate(e.startsAt) : `${formatTime(e.startsAt)} to ${formatTime(e.endsAt)}`, startsAt: e.startsAt, image: e.imageUrl ?? e.activityImage,
    status: past ? <StatusBadge status="completed" /> : left === 0 ? <StatusBadge status="cancelled" label="Fully booked" /> : <span className="font-semibold text-brand">{left} {left === 1 ? "place" : "places"} left</span>,
  };
}

export function fromCampaign({ programme: p, ngo, photo }: PublicCampaign): Opportunity {
  const sameDay = formatDate(p.startsAt) === formatDate(p.endsAt);
  return {
    id: p.id, href: campaignPath(p.id), title: p.title, category: CAMPAIGNS[p.kind].label, organiser: ngo.name, place: `${p.venue}, ${p.city}`,
    when: sameDay ? `${formatTime(p.startsAt)} to ${formatTime(p.endsAt)}` : `Until ${formatDate(p.endsAt)}`, startsAt: p.startsAt,
    image: photo ?? CAMPAIGN_IMAGES[p.kind], status: <PhaseBadge phase={campaignPhase(p)} />,
  };
}

export function DateTile({ date, className = "bg-marigold" }: { date: Date; className?: string }) {
  return (
    <span className={`grid size-14 shrink-0 place-content-center rounded-lg text-center text-ink ${className}`} aria-hidden="true">
      <b className="block text-xl font-bold leading-none tracking-tight tabular-nums">{dayOf(date)}</b>
      <span className="mt-1 block text-xs font-semibold leading-none">{monthOf(date)}</span>
    </span>
  );
}

const cover = "after:absolute after:inset-0 after:rounded-2xl";
const Meta = ({ item, organiser = true }: { item: Opportunity; organiser?: boolean }) => (
  <ul className="space-y-1.5 text-[.9375rem] text-muted [&_svg]:mt-1 [&_svg]:size-4 [&_svg]:shrink-0">
    <li className="flex gap-2"><Clock aria-hidden="true" /><span><span className="sr-only">{formatDate(item.startsAt)}, </span>{item.when}</span></li>
    <li className="flex gap-2"><MapPin aria-hidden="true" /><span className="min-w-0">{item.place}</span></li>
    {organiser && <li className="flex gap-2"><Building2 aria-hidden="true" /><span className="min-w-0">{item.organiser}</span></li>}
  </ul>
);

export function OpportunityCard({ item, large = false, as: Heading = "h3" }: { item: Opportunity; large?: boolean; as?: "h2" | "h3" }) {
  return (
    <article className="card group relative flex h-full flex-col overflow-hidden transition-shadow duration-300 hover:shadow-lift">
      <div className={large ? "relative min-h-64 flex-1 overflow-hidden bg-tint sm:min-h-80" : "relative aspect-[16/10] overflow-hidden bg-tint"}>
        {item.image && <Photo src={item.image} alt="" sizes={large ? "(min-width: 1024px) 44rem, 100vw" : "(min-width: 1024px) 26rem, 100vw"} className="object-cover object-[50%_22%] transition-transform duration-700 group-hover:scale-[1.03]" />}
        <DateTile date={item.startsAt} className="absolute left-4 top-4 bg-marigold" />
      </div>
      <div className={large ? "p-5 sm:p-7" : "flex flex-1 flex-col p-5"}>
        <p className="text-sm font-semibold text-brand">{item.category}</p>
        <Heading className={large ? "mt-1 text-2xl sm:text-[1.75rem]" : "mt-1 text-lg"}><Link href={item.href} className={`${cover} group-hover:text-brand`}>{item.title}</Link></Heading>
        <div className="mt-3"><Meta item={item} /></div>
        <p className="mt-auto pt-4">{item.status}</p>
      </div>
    </article>
  );
}

/** One line per opportunity: photo, what it is, where, and how many places are left. */
export function OpportunityRow({ item, compact = false, as: Heading = "h3" }: { item: Opportunity; compact?: boolean; as?: "h2" | "h3" }) {
  if (compact) {
    return (
      <article className="group relative flex items-center gap-4 rounded-xl px-3 py-3.5 transition-colors hover:bg-canvas">
        <DateTile date={item.startsAt} className="bg-tint" />
        <div className="min-w-0">
          <Heading className="text-base leading-snug"><Link href={item.href} className={`${cover} group-hover:text-brand`}>{item.title}</Link></Heading>
          <p className="mt-0.5 text-[.9375rem] text-muted"><span className="sr-only">{formatDate(item.startsAt)}, </span>{item.when}, {item.place}</p>
        </div>
      </article>
    );
  }
  return (
    <article className="card group relative grid overflow-hidden transition-shadow duration-300 hover:shadow-lift sm:grid-cols-[13rem_1fr] lg:grid-cols-[16rem_1fr_auto]">
      <div className="relative aspect-[16/9] bg-tint sm:aspect-auto sm:min-h-44">
        {item.image && <Photo src={item.image} alt="" sizes="(min-width: 640px) 16rem, 100vw" className="object-cover object-[50%_22%]" />}
        <DateTile date={item.startsAt} className="absolute left-3 top-3 bg-marigold" />
      </div>
      <div className="min-w-0 p-5 lg:px-7 lg:py-6">
        <p className="text-sm font-semibold text-brand">{item.category}</p>
        <Heading className="mb-3 mt-1 text-xl"><Link href={item.href} className={`${cover} group-hover:text-brand`}>{item.title}</Link></Heading>
        <Meta item={item} organiser={false} />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3.5 sm:col-start-2 lg:col-start-auto lg:min-w-44 lg:flex-col lg:items-end lg:justify-center lg:border-l lg:border-t-0 lg:px-7">
        {item.status}
        <span className="font-semibold group-hover:underline group-hover:underline-offset-4" aria-hidden="true">View details</span>
      </div>
    </article>
  );
}
