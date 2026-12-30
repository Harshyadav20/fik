import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { OpportunityCard, OpportunityRow, fromEvent } from "@/components/site/opportunity";
import { PageIntro } from "@/components/site/page-intro";
import { EmptyState, FilterTabs, buttonClass } from "@/components/ui";
import { getPastEvents, getPublishedActivities, getUpcomingEvents } from "@/lib/queries";

export const metadata: Metadata = { title: "Events" };

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ activity?: string }> }) {
  const { activity: slug } = await searchParams;
  const activities = await getPublishedActivities();
  const selected = activities.find((a) => a.slug === slug);
  const [upcoming, past] = await Promise.all([
    getUpcomingEvents({ activityId: selected?.id }),
    getPastEvents({ activityId: selected?.id, limit: 6 }),
  ]);
  return (
    <>
      <PageIntro title="Find an event you can join">Browse events organised by EcoCare Mission, compare dates and reserve your place online.</PageIntro>
      <div className="wrap pb-24">
        <div className="mb-7"><FilterTabs label="Filter by initiative" name="activity" value={selected?.slug} all="All events" options={activities.map((a) => [a.slug, a.title] as const)} path="/events" /></div>
        {upcoming.length ? (
          <ul className="space-y-4">{upcoming.map((e) => <li key={e.id}><OpportunityRow item={fromEvent(e)} as="h2" /></li>)}</ul>
        ) : (
          <EmptyState icon={CalendarClock} title={selected ? `No upcoming ${selected.title.toLowerCase()} events` : "No upcoming events at the moment"} action={<Link href={selected ? "/events" : "/volunteer"} className={buttonClass("primary")}>{selected ? "See all events" : "Join as a volunteer"}</Link>}>
            {selected ? "Other initiatives may have dates that suit you." : "Join as a volunteer now, and you will be ready to register when new dates are published."}
          </EmptyState>
        )}
        <p className="mt-6 text-muted">Looking for events run by other organisations? <Link href="/campaigns" className="link">Browse NGO campaigns</Link></p>
        {past.length > 0 && (
          <section className="mt-16">
            <h2 className="heading mb-6">Recently completed</h2>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{past.map((e) => <li key={e.id}><OpportunityCard item={fromEvent(e, true)} /></li>)}</ul>
          </section>
        )}
      </div>
    </>
  );
}
