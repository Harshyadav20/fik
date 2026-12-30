import { ArrowRight, BadgeCheck, CalendarCheck, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { CampaignFinder } from "@/components/site/campaign-finder";
import { recordedResults } from "@/components/site/impact-figures";
import { InitiativeMosaic } from "@/components/site/initiative-mosaic";
import { OpportunityCard, OpportunityRow, fromCampaign, fromEvent } from "@/components/site/opportunity";
import { PhotoMosaic } from "@/components/site/photo-mosaic";
import { buttonClass } from "@/components/ui";
import { campaignCities, listPublicProgrammes } from "@/lib/ngo";
import { getGallery, getPublishedActivities, getUpcomingEvents } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { getPublicImpact } from "@/lib/stats";

const STEPS = [
  [Search, "Find what suits you", "Search by cause, city or date. Each listing gives the full address and what to bring."],
  [CalendarCheck, "Reserve your place", "Register online for EcoCare events. A coordinator confirms your place, and you can track it in your account."],
  [BadgeCheck, "Take part and keep a record", "Your attendance, hours and certificates stay together in one volunteer profile."],
] as const;

export default async function HomePage() {
  const [settings, activities, events, campaigns, cities, impact, gallery] = await Promise.all([
    getSettings(),
    getPublishedActivities(),
    getUpcomingEvents({ limit: 5 }),
    listPublicProgrammes({ when: "open", limit: 5 }),
    campaignCities(),
    getPublicImpact(),
    getGallery({ type: "photo", limit: 5 }),
  ]);
  const [first, ...rest] = settings.heroHeading.split(/(?<=,)\s+/);
  const [featured, ...others] = [...events.map((e) => fromEvent(e)), ...campaigns.filter((c) => c.programme.status === "published").map(fromCampaign)]
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()).slice(0, 5);
  const results = recordedResults(impact).slice(0, 4);

  return (
    <>
      <section className="overflow-x-clip">
        <div className="wrap grid gap-x-14 gap-y-10 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:pt-16">
          <div className="rise lg:pb-52 lg:pt-6">
            <h1 className="display">{first} <span className="text-brand">{rest.join(" ")}</span></h1>
            <p className="mt-6 max-w-lg text-lg text-muted">{settings.heroText}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/campaigns" className={buttonClass("primary", "lg")}>Explore campaigns</Link>
              <Link href="/volunteer" className={buttonClass("secondary", "lg")}>Become a volunteer</Link>
            </div>
          </div>
          <figure className="relative max-lg:aspect-[4/3] lg:-mr-[max(clamp(1.25rem,3.2vw,2.5rem),calc((100vw-80rem)/2+2.5rem))]">
            <Image src="/images/v3/hero-community.jpg" alt="Neighbours of all ages planting a young tree together in a city park" fill priority sizes="(min-width: 1024px) 56vw, 100vw" className="rounded-2xl object-cover object-[30%_50%] lg:rounded-r-none" />
            <figcaption className="absolute right-4 top-4 rounded-md bg-ink/75 px-2.5 py-1 text-xs font-medium text-white">Illustrative photo</figcaption>
          </figure>
        </div>
        <div className="wrap relative z-10 mt-6 lg:-mt-24"><CampaignFinder cities={cities} /></div>
      </section>

      <section className="wrap py-20 sm:py-28">
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.25fr]">
          <div>
            <h2 className="heading">Take part in three steps</h2>
            <p className="mt-5 max-w-md text-lg text-muted">EcoCare Mission brings local events, approved NGOs and your volunteer record together in one place.</p>
            <Link href="/about" className="link mt-6 inline-flex items-center gap-2">About EcoCare Mission <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {STEPS.map(([Icon, title, text]) => (
              <li key={title} className="flex gap-5 py-6">
                <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-tint text-brand"><Icon className="size-6" aria-hidden="true" /></span>
                <div><h3 className="text-lg">{title}</h3><p className="mt-1 text-muted">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {activities.length > 0 && (
        <section className="wrap pb-20 sm:pb-28">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
            <h2 className="heading max-w-xl">Choose the work you care about</h2>
            <Link href="/activities" className="link inline-flex items-center gap-2">All initiatives <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </div>
          <InitiativeMosaic items={activities.slice(0, 6)} />
        </section>
      )}

      <section className="border-y border-line bg-white">
        <div className="wrap py-20 sm:py-24">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
            <h2 className="heading">Upcoming opportunities</h2>
            <p className="flex flex-wrap gap-x-6 gap-y-1"><Link href="/events" className="link">All events</Link><Link href="/campaigns" className="link">All campaigns</Link></p>
          </div>
          {featured ? (
            <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
              <OpportunityCard item={featured} large />
              <div className="flex flex-col">
                {others.length > 0 && <ul className="-mx-3 mb-5 flex flex-1 flex-col divide-y divide-line">{others.map((item) => <li key={item.id} className="grid flex-1 content-center"><OpportunityRow item={item} compact /></li>)}</ul>}
                <div className="mt-auto rounded-2xl bg-tint p-6">
                  <h3 className="text-lg">Nothing on a day you are free?</h3>
                  <p className="mt-1 text-muted">Join with your interests and availability, and you will be ready to register when new dates are published.</p>
                  <Link href="/volunteer" className="link mt-3 inline-block">Join as a volunteer</Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid overflow-hidden rounded-2xl bg-tint lg:grid-cols-2">
              <div className="flex flex-col items-start justify-center p-7 sm:p-10">
                <h3 className="text-2xl">New dates are being planned</h3>
                <p className="mt-2 max-w-md text-lg text-muted">Join now and choose the causes you care about. You can register for the next event as soon as it is announced.</p>
                <div className="mt-6 flex flex-wrap gap-3"><Link href="/volunteer" className={buttonClass("primary")}>Join as a volunteer</Link><Link href="/activities" className={buttonClass("secondary")}>Explore initiatives</Link></div>
              </div>
              <div className="relative min-h-64"><Image src="/images/v3/volunteers-portrait.jpg" alt="Two volunteers carrying a crate of saplings" fill sizes="(min-width: 1024px) 38rem, 100vw" className="object-cover object-[50%_30%]" /></div>
            </div>
          )}
        </div>
      </section>

      <section className="wrap py-20 sm:py-28">
        <div className="on-dark grid overflow-hidden rounded-2xl bg-ink text-white lg:grid-cols-[1.1fr_1fr]">
          <div className="p-7 sm:p-12 lg:py-16">
            <h2 className="heading">Running an NGO? Put your campaign in front of people ready to help</h2>
            <ul className="mt-6 space-y-3 text-lg text-white/85">
              {["Publish campaigns with dates, addresses and maps", "Post photo updates while your event is running", "Request certificates for the people who took part"].map((t) => <li key={t} className="flex gap-3"><BadgeCheck className="mt-1 size-5 shrink-0 text-marigold" aria-hidden="true" />{t}</li>)}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/contact" className={buttonClass("marigold")}>Become a partner</Link>
              <Link href="/ngos" className={buttonClass("outline-light")}>Meet our NGO partners</Link>
            </div>
          </div>
          <div className="relative min-h-72"><Image src="/images/v3/ngo-partners.jpg" alt="An NGO team planning around a map" fill sizes="(min-width: 1024px) 40rem, 100vw" className="object-cover" /></div>
        </div>
      </section>

      <section className="wrap pb-20 sm:pb-28">
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.25fr] lg:items-start">
          <div>
            <h2 className="heading">Impact you can check</h2>
            <p className="mt-4 max-w-md text-lg text-muted">Coordinators weigh, count and sign off results after each event. We publish those records and nothing else.</p>
            <Link href="/impact" className="link mt-5 inline-flex items-center gap-2">See how we measure impact <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </div>
          {results.length > 0 ? (
            <dl className="card grid gap-px overflow-hidden bg-line! sm:grid-cols-2">
              {results.map((r) => <div key={r.label} className="flex flex-col-reverse justify-end bg-white p-6 sm:p-7"><dt className="mt-1 text-muted">{r.label}</dt><dd className="text-4xl font-bold tracking-tight tabular-nums text-brand sm:text-5xl">{r.value}</dd></div>)}
            </dl>
          ) : (
            <div className="card p-6 sm:p-8">
              <h3 className="text-xl">Our first results are on the way</h3>
              <p className="mt-2 text-muted">These are the results we will publish once the first events have been completed and signed off.</p>
              <ul className="mt-5 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
                {["Plastic and coastal waste, in kg", "Clothes reused and recycled", "Saplings planted and surviving", "People at camps and workshops"].map((t) => <li key={t} className="flex gap-2.5"><BadgeCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />{t}</li>)}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section className="wrap pb-20 sm:pb-28">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h2 className="heading">See what taking part looks like</h2>
          <Link href="/gallery" className="link inline-flex items-center gap-2">Open the gallery <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </div>
        <PhotoMosaic photos={gallery.length >= 5 ? gallery : undefined} />
      </section>
    </>
  );
}
