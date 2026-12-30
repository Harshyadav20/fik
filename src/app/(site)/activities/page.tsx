import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { KIND_ICONS } from "@/components/site/icons";
import { PageIntro } from "@/components/site/page-intro";
import { Photo } from "@/components/site/photo";
import { EmptyState, buttonClass } from "@/components/ui";
import { getPublishedActivities, getUpcomingEvents } from "@/lib/queries";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Initiatives" };

export default async function ActivitiesPage() {
  const [activities, events] = await Promise.all([getPublishedActivities(), getUpcomingEvents()]);
  return (
    <>
      <PageIntro title="Practical ways to help, all year round">Our initiatives support people and protect local environments. Open one to learn how it works, how to prepare and when the next event takes place.</PageIntro>
      <div className="wrap pb-20 sm:pb-24">
        {activities.length ? (
          <ul className="grid gap-5 md:grid-cols-2">
            {activities.map((a) => {
              const Icon = KIND_ICONS[a.kind];
              const next = events.find((e) => e.kind === a.kind);
              return (
                <li key={a.id} className="card group relative flex flex-col overflow-hidden transition-shadow duration-300 hover:shadow-lift">
                  <div className="relative aspect-[16/9] overflow-hidden bg-tint">{a.imageUrl && <Photo src={a.imageUrl} alt="" sizes="(min-width: 768px) 40rem, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />}</div>
                  <div className="flex flex-1 gap-4 p-5 sm:p-7">
                    <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-tint text-brand"><Icon className="size-6" aria-hidden="true" /></span>
                    <div className="flex flex-1 flex-col">
                      <h2 className="text-xl sm:text-2xl"><Link href={`/activities/${a.slug}`} className="after:absolute after:inset-0 after:rounded-2xl group-hover:text-brand">{a.title}</Link></h2>
                      <p className="mt-1.5 text-muted">{a.summary}</p>
                      <p className="mt-auto flex items-center justify-between gap-3 pt-5 font-semibold">{next ? <span>Next event: {formatDate(next.startsAt)}</span> : <span className="font-medium text-muted">Next date to be announced</span>}<ArrowRight className="size-5 text-brand transition-transform group-hover:translate-x-1" aria-hidden="true" /></p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <EmptyState title="Our initiatives are being updated" action={<Link href="/events" className={buttonClass("secondary")}>See events</Link>}>You can still browse and register for events.</EmptyState>}
        <section className="mt-14 flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-tint p-6 sm:p-9">
          <div><h2 className="text-2xl">Interested in more than one?</h2><p className="mt-1 text-muted">Choose as many causes as you like when you join.</p></div>
          <Link href="/volunteer" className={buttonClass("primary")}>Join as a volunteer</Link>
        </section>
      </div>
    </>
  );
}
