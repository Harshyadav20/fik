import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { ApiForm } from "@/components/forms/api-form";
import { Field, RadioCards, Select, TextArea } from "@/components/forms/fields";
import { toOptions } from "@/lib/options";
import { PhotoHero } from "@/components/site/photo-hero";
import { DateTile } from "@/components/site/opportunity";
import { GalleryGrid } from "@/components/site/gallery-grid";
import { Paragraphs, StatusBadge, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { gallery, registrations } from "@/db/schema";
import { BLOOD_GROUPS, METRICS, METRIC_KEYS, formatQuantity } from "@/lib/constants";
import { seatsTaken } from "@/lib/events";
import { getEventBySlug } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";
import { getImpactTotals } from "@/lib/stats";
import { formatLongDate, formatRange, formatTime } from "@/lib/time";

type Props = { params: Promise<{ slug: string }> };
const getEvent = cache(getEventBySlug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  return event ? { title: event.title, description: `${formatRange(event.startsAt, event.endsAt)} at ${event.venue}` } : {};
}

export default async function EventPage({ params }: Props) {
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  const user = await getCurrentUser();
  const [taken, totals, photos, mine] = await Promise.all([
    seatsTaken(event.id),
    getImpactTotals(event.id),
    db.select().from(gallery).where(and(eq(gallery.eventId, event.id), eq(gallery.isPublished, true))).limit(12),
    user
      ? db.query.registrations.findFirst({ where: and(eq(registrations.eventId, event.id), eq(registrations.userId, user.id)) })
      : undefined,
  ]);
  const { kind } = event.activity;
  const left = Math.max(0, event.capacity - taken);
  const open = event.status === "published" && event.startsAt > new Date();
  const results = METRIC_KEYS.filter((m) => totals[m] > 0);
  const image = event.imageUrl ?? event.activity.imageUrl;
  const joined = mine && mine.status !== "cancelled";
  const participantLabel = { blood_donation: "Donate blood", tree_distribution: "Collect saplings", water_harvesting: "Attend the training" }[kind as string] ?? "Take part";

  return (
    <>
      <PhotoHero image={image} title={event.title} trail={[["/events", "Events"], [`/activities/${event.activity.slug}`, event.activity.title]]}>
        <div className="mt-6 flex items-center gap-4">
          <DateTile date={event.startsAt} />
          <p className="text-lg"><b className="block">{formatLongDate(event.startsAt)}</b><span className="text-muted">{formatTime(event.startsAt)}, {event.venue}</span></p>
        </div>
        {open && !joined && left > 0 && <a href="#register" className={buttonClass("primary", "lg", "mt-7 lg:hidden")}>Register for this event</a>}
      </PhotoHero>

      <div className="wrap grid gap-x-16 gap-y-10 py-12 sm:py-16 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-10">
          {event.status === "cancelled" && <p role="status" className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-lg font-medium text-red-800">This event has been cancelled.</p>}
          <section><h2 className="mb-3 text-2xl">About this event</h2><Paragraphs text={event.description} className="max-w-2xl text-lg text-ink-soft" /></section>

          {(results.length > 0 || event.progressNote) && (
            <section>
              <h2 className="text-2xl text-ink">Results</h2>
              {event.progressNote && <p className="mt-2 max-w-2xl whitespace-pre-line text-muted">{event.progressNote}</p>}
              {results.length > 0 && (
                <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-4">
                  {results.map((m) => (
                    <div key={m} className="flex flex-col-reverse">
                      <dt className="text-muted">{METRICS[m].label}</dt>
                      <dd className="text-3xl font-semibold text-ink">{formatQuantity(totals[m])} <span className="text-lg">{METRICS[m].unit}</span></dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          )}
          {photos.length > 0 && <section><h2 className="mb-4 text-2xl text-ink">Photos and videos</h2><GalleryGrid items={photos} /></section>}
        </div>

        <aside id="register" className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <dl className="card divide-y divide-line">
            {([
              ["When", formatRange(event.startsAt, event.endsAt)],
              ["Where", <>{event.venue}<br /><span className="text-muted">{event.location}</span>{event.mapUrl && <><br /><a className="link" href={event.mapUrl} target="_blank" rel="noopener noreferrer">Open map</a></>}</>],
              event.partnerName && [kind === "blood_donation" ? "Medical partner" : "Partner", event.partnerName],
              event.coordinator && ["Coordinator", event.coordinator.name],
              open && ["Places", left > 0 ? `${left} of ${event.capacity} available` : "Fully booked"],
            ].filter(Boolean) as [string, React.ReactNode][]).map(([term, value]) => (
              <div key={term} className="px-5 py-3.5"><dt className="text-sm text-muted">{term}</dt><dd className="font-medium">{value}</dd></div>
            ))}
          </dl>

          {joined ? (
            <div className="card p-5">
              <p className="flex items-center justify-between gap-3 font-semibold">Your registration <StatusBadge status={mine.status} /></p>
              {mine.status === "pending" && <p className="mt-2 text-muted">Your place is reserved. You will be notified when a coordinator confirms it.</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/dashboard/events" className={buttonClass("secondary", "sm")}>My events</Link>
                {open && mine.status !== "rejected" && (
                  <ActionButton url={`/api/registrations/${mine.id}`} body={{ status: "cancelled" }} variant="danger" confirm={{ title: "Cancel your registration?", text: "Your place will be offered to someone else.", label: "Cancel registration" }}>
                    Cancel registration
                  </ActionButton>
                )}
              </div>
            </div>
          ) : !open ? (
            <p className="card p-5 text-muted">{event.status === "cancelled" ? "Registration is closed." : "This event has started or finished, so registration is closed."}</p>
          ) : left === 0 ? (
            <p className="card p-5 font-medium">This event is fully booked. Places may open up if someone cancels.</p>
          ) : user ? (
            <div className="card p-5">
              <h2 className="mb-4 text-xl">Reserve your place</h2>
              <ApiForm action="/api/registrations" submitLabel="Register" extra={{ eventId: event.id }}>
                <RadioCards legend="How would you like to join?" name="role" defaultValue="participant" options={[{ value: "participant", label: participantLabel }, { value: "volunteer", label: "Help run the event" }]} />
                {kind === "blood_donation" && <Select label="Blood group" name="bloodGroup" placeholder="I am not sure" options={toOptions(BLOOD_GROUPS)} hint="Only the coordinator and admins can see this." />}
                {kind === "tree_distribution" && <Field label="Saplings you can care for" name="saplings" type="number" min={1} max={10} defaultValue={1} required />}
                <TextArea label="Note for the coordinator" name="note" rows={2} maxLength={500} />
              </ApiForm>
            </div>
          ) : (
            <div className="card p-5">
              <h2 className="text-xl">Reserve your place</h2>
              <p className="mt-1 text-muted">Create a free account to reserve your place and receive updates.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/register?next=/events/${event.slug}`} className={buttonClass("primary")}>Create account</Link>
                <Link href={`/login?next=/events/${event.slug}`} className={buttonClass("secondary")}>Sign in</Link>
              </div>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
