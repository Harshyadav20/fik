import { and, eq } from "drizzle-orm";
import { CalendarClock, ChevronDown, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { DonationForm } from "@/components/site/donation-form";
import { PhotoHero } from "@/components/site/photo-hero";
import { GalleryGrid } from "@/components/site/gallery-grid";
import { MetricList } from "@/components/site/impact-figures";
import { OpportunityRow, fromEvent } from "@/components/site/opportunity";
import { EmptyState, Paragraphs, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { activities } from "@/db/schema";
import { KIND_METRICS, formatQuantity } from "@/lib/constants";
import { getCentres, getGallery, getUpcomingEvents } from "@/lib/queries";
import { presentInitiative } from "@/lib/initiatives";
import { getCurrentUser } from "@/lib/session";
import { getCategoryBreakdown, getPublicImpact } from "@/lib/stats";

type Props = { params: Promise<{ slug: string }> };

const getActivity = cache(async (slug: string) => {
  const [row] = await db.select().from(activities).where(and(eq(activities.slug, slug), eq(activities.isPublished, true)));
  return row && presentInitiative(row);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const activity = await getActivity((await params).slug);
  return activity ? { title: activity.title, description: activity.summary } : {};
}

export default async function ActivityPage({ params }: Props) {
  const activity = await getActivity((await params).slug);
  if (!activity) notFound();

  const donates = activity.kind === "clothes_recycling" ? "clothes" : activity.kind === "plastic_collection" ? "plastic" : null;
  const [events, photos, centres, impact, categories, user] = await Promise.all([
    getUpcomingEvents({ activityId: activity.id, limit: 6 }),
    getGallery({ activityId: activity.id, limit: 6 }),
    donates ? getCentres(donates) : [],
    getPublicImpact(),
    donates ? getCategoryBreakdown(donates === "clothes" ? "clothes_collected" : "plastic_collected_kg") : [],
    getCurrentUser(),
  ]);
  const metrics = KIND_METRICS[activity.kind];
  const participants =
    activity.kind === "blood_donation" ? impact.bloodParticipants : activity.kind === "water_harvesting" ? impact.trainingParticipants : null;
  const recycled = activity.kind === "plastic_collection" && impact.totals.plastic_collected_kg > 0
    ? Math.min(100, Math.round((impact.totals.plastic_recycled_kg / impact.totals.plastic_collected_kg) * 100))
    : null;
  const biggest = Math.max(...categories.map((c) => c.total), 1);

  return (
    <>
      <PhotoHero image={activity.imageUrl} title={activity.title} trail={[["/activities", "Initiatives"]]}>
        <p className="mt-4 max-w-xl text-lg text-muted">{activity.summary}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          {donates
            ? <><a href="#donate" className={buttonClass("primary", "lg")}>Donate {donates}</a><a href="#events" className={buttonClass("secondary", "lg")}>See upcoming events</a></>
            : <><a href="#events" className={buttonClass("primary", "lg")}>See upcoming events</a><Link href="/volunteer" className={buttonClass("secondary", "lg")}>Become a volunteer</Link></>}
        </div>
      </PhotoHero>

      <div className="wrap grid gap-x-16 gap-y-14 py-14 sm:py-20 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-16">
          <Paragraphs text={activity.description} className="max-w-2xl text-lg text-ink-soft" />

          {activity.steps.length > 0 && (
            <section>
              <h2 className="heading text-ink">How it works</h2>
              <ol className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2">
                {activity.steps.map((step, i) => (
                  <li key={step.title} className="flex gap-4">
                    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg bg-tint font-bold text-brand">{i + 1}</span>
                    <div><h3 className="text-lg">{step.title}</h3><p className="mt-1 text-muted">{step.body}</p></div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section id="events">
            <h2 className="heading text-ink">Upcoming events</h2>
            <div className="mt-6">
              {events.length ? <ul className="space-y-4">{events.map((e) => <li key={e.id}><OpportunityRow item={fromEvent(e)} /></li>)}</ul> : (
                <EmptyState icon={CalendarClock} title="The next date has not been announced" action={<Link href="/volunteer" className={buttonClass("secondary")}>Join as a volunteer</Link>}>Add this initiative to your interests and register when the event is published.</EmptyState>
              )}
            </div>
          </section>

          {activity.guidance.length > 0 && (
            <section>
              <h2 className="heading text-ink">Before you take part</h2>
              <div className="mt-6 card divide-y divide-line px-5">
                {activity.guidance.map((g, i) => (
                  <details key={g.title} open={i === 0} className="group py-4">
                    <summary className="flex items-center justify-between gap-4 text-lg font-semibold marker:content-none">
                      {g.title}
                      <ChevronDown className="size-5 shrink-0 text-brand transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <p className="mt-2 max-w-2xl whitespace-pre-line text-muted">{g.body}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {donates && (
            <section id="donate">
              <h2 className="heading text-ink">Donate {donates}</h2>
              <p className="mt-2 mb-6 text-muted">Register your donation before you drop it off, so the centre knows what to expect.</p>
              <DonationForm type={donates} centres={centres} user={user} />
            </section>
          )}
        </div>

        <aside className="space-y-8 lg:self-start">
          {(metrics.length > 0 || participants !== null) && (
            <section>
              <h2 className="mb-3 text-xl text-ink">Results to date</h2>
              {metrics.length > 0 ? <MetricList metrics={metrics} totals={impact.totals} /> : (
                <div className="card p-5">
                  <p className="text-4xl font-semibold text-ink">{formatQuantity(participants!)}</p>
                  <p className="text-muted">{activity.kind === "blood_donation" ? "people have attended our camps" : "people have attended our workshops"}</p>
                </div>
              )}
              {recycled !== null && (
                <div className="mt-4">
                  <p className="mb-1.5 flex justify-between text-sm"><span>Collected plastic sent for recycling</span><b>{recycled}%</b></p>
                  <div className="h-2.5 overflow-hidden rounded-full bg-tint-deep"><div className="h-full rounded-full bg-brand" style={{ width: `${recycled}%` }} /></div>
                </div>
              )}
            </section>
          )}
          {categories.length > 0 && (
            <section>
              <h2 className="mb-3 text-xl text-ink">Collected by type</h2>
              <ul className="space-y-3">
                {categories.map((c) => (
                  <li key={c.category}>
                    <p className="mb-1 flex justify-between gap-3 text-sm"><span>{c.category}</span><span className="tabular-nums">{formatQuantity(c.total)} {donates === "plastic" ? "kg" : "pieces"}</span></p>
                    <div className="h-2 rounded-full bg-tint"><div className="h-full rounded-full bg-brand" style={{ width: `${(c.total / biggest) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {donates && (
            <section>
              <h2 className="mb-3 text-xl text-ink">Collection centres</h2>
              {centres.length ? (
                <ul className="space-y-3">
                  {centres.map((c) => (
                    <li key={c.id} className="card p-4">
                      <p className="font-semibold">{c.name}</p>
                      <p className="mt-1 flex gap-2 text-sm text-muted"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{c.address}, {c.city}</p>
                      {c.openingHours && <p className="mt-1 text-sm text-muted">{c.openingHours}</p>}
                      {c.phone && <p className="mt-1 text-sm"><a className="link" href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}>{c.phone}</a></p>}
                    </li>
                  ))}
                </ul>
              ) : <p className="text-muted">No collection centres are open yet. Register your donation and we will contact you about where to bring it.</p>}
            </section>
          )}
        </aside>
      </div>

      {photos.length > 0 && (
        <section className="border-t border-line bg-white"><div className="wrap py-16 sm:py-20">
          <h2 className="heading mb-7 text-ink">Photos and videos</h2>
          <GalleryGrid items={photos} />
        </div></section>
      )}
    </>
  );
}
