import { METRICS, formatQuantity } from "@/lib/constants";
import type { getPublicImpact } from "@/lib/stats";

export type Impact = Awaited<ReturnType<typeof getPublicImpact>>;

const singular = (label: string) => label.replace(/\b(saplings|pieces|events)\b/, (w) => w.slice(0, -1)).replace("people", "person");

/** Results of the work itself. Nothing is returned until something has been recorded. */
export function recordedResults(impact: Impact) {
  const t = impact.totals;
  return ([
    [t.plastic_collected_kg, "kg of plastic collected"],
    [t.waste_collected_kg, "kg of coastal waste cleared"],
    [t.trees_distributed, "saplings handed out"],
    [t.clothes_collected, "pieces of clothing collected"],
    [impact.bloodParticipants, "people at blood donation camps"],
    [impact.trainingParticipants, "people trained in rainwater harvesting"],
    [impact.eventsCompleted, "events completed"],
  ] as const).filter(([value]) => value > 0).map(([value, label]) => ({ value: formatQuantity(value), label: value === 1 ? singular(label) : label }));
}

export function MetricList({ metrics, totals }: { metrics: (keyof typeof METRICS)[]; totals: Impact["totals"] }) {
  return (
    <dl className="divide-y divide-line">
      {metrics.map((m) => (
        <div key={m} className="flex items-baseline justify-between gap-4 py-3">
          <dt className="text-muted">{METRICS[m].label}</dt>
          <dd className="whitespace-nowrap font-bold tabular-nums">{formatQuantity(totals[m])} <span className="font-normal text-muted">{METRICS[m].unit}</span></dd>
        </div>
      ))}
    </dl>
  );
}
