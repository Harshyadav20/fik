import type { Metadata } from "next";
import { ClipboardCheck, Shirt, Sprout, Waves } from "lucide-react";
import Link from "next/link";
import { MetricList, recordedResults } from "@/components/site/impact-figures";
import { PageIntro } from "@/components/site/page-intro";
import { EmptyState, StatGrid, buttonClass } from "@/components/ui";
import { formatQuantity } from "@/lib/constants";
import { getPublicImpact } from "@/lib/stats";

export const metadata: Metadata = { title: "Our impact" };

export default async function ImpactPage() {
  const impact = await getPublicImpact();
  const results = recordedResults(impact);
  const groups = [
    ["Coast and plastic", Waves, ["waste_collected_kg", "plastic_collected_kg", "plastic_recycled_kg"]],
    ["Clothing", Shirt, ["clothes_collected", "clothes_distributed", "clothes_recycled"]],
    ["Trees", Sprout, ["trees_distributed", "trees_planted", "trees_surviving"]],
  ] as const;
  return (
    <>
      <PageIntro title="Results you can trace back to real events" image="/images/v3/coastal-cleanup.jpg" alt="Volunteers collecting litter along a beach" crop="50% 60%">
        Every figure on this page is calculated from records that coordinators enter after an event. Nothing is estimated.
      </PageIntro>
      {results.length > 0 ? (
        <section className="on-dark bg-ink text-white">
          <dl className="wrap grid gap-x-10 gap-y-8 py-12 sm:grid-cols-2 sm:py-16 lg:grid-cols-4">
            {results.slice(0, 4).map((r) => <div key={r.label} className="flex flex-col-reverse justify-end"><dt className="mt-1 text-white/80">{r.label}</dt><dd className="text-5xl font-bold tracking-tight tabular-nums">{r.value}</dd></div>)}
          </dl>
        </section>
      ) : (
        <div className="wrap"><EmptyState icon={ClipboardCheck} title="No results have been published yet" action={<Link href="/events" className={buttonClass("primary")}>Join an upcoming event</Link>}>Figures will appear as soon as the first event is completed and its results are signed off.</EmptyState></div>
      )}
      <div className="wrap space-y-16 py-16 sm:py-20">
        <section>
          <h2 className="heading mb-6">People taking part</h2>
          <StatGrid items={[
            { label: "Approved volunteers", value: formatQuantity(impact.volunteers) },
            { label: "People who attended", value: formatQuantity(impact.people) },
            { label: "Hours contributed", value: formatQuantity(impact.hours) },
            { label: "Events completed", value: formatQuantity(impact.eventsCompleted) },
            { label: "At blood donation camps", value: formatQuantity(impact.bloodParticipants) },
            { label: "At rainwater workshops", value: formatQuantity(impact.trainingParticipants) },
          ]} />
        </section>
        <section>
          <h2 className="heading mb-6">Materials and trees</h2>
          <div className="grid gap-5 lg:grid-cols-3">
            {groups.map(([title, Icon, metrics]) => (
              <div key={title} className="card p-5 sm:p-6"><h3 className="mb-2 flex items-center gap-3 text-lg"><Icon className="size-6 text-brand" aria-hidden="true" />{title}</h3><MetricList metrics={[...metrics]} totals={impact.totals} /></div>
            ))}
          </div>
        </section>
        <section className="grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.6fr]">
          <h2 className="heading">How we measure</h2>
          <dl className="divide-y divide-line border-y border-line">
            {[
              ["Attendance", "A person is counted only after a coordinator marks them present."],
              ["Donations", "Clothes and plastic are counted when they are received, not when they are promised."],
              ["Weights", "Waste and plastic are weighed and entered in kilograms."],
              ["Corrections", "If a record is corrected, the totals on this page update with it."],
            ].map(([t, d]) => <div key={t} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[10rem_1fr]"><dt className="font-bold">{t}</dt><dd className="text-muted">{d}</dd></div>)}
          </dl>
        </section>
      </div>
    </>
  );
}
