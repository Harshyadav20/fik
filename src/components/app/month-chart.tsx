import clsx from "clsx";
import { formatQuantity } from "@/lib/constants";

const short = (month: string) =>
  new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));

/** One measure by month. The report table below carries the same figures for screen readers. */
export function MonthChart({ title, unit, total, points }: { title: string; unit: string; total: number; points: { month: string; value: number }[] }) {
  const peak = Math.max(...points.map((p) => p.value));
  return (
    <figure className="card min-w-0 p-5">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-muted"><b className="text-lg">{formatQuantity(total)}</b> {unit}</span>
      </figcaption>
      {peak === 0 ? <p className="grid h-24 place-items-center text-muted">No records in this period</p> : (
        <div className="mt-4 flex h-36 items-end gap-1 sm:gap-1.5 border-b border-line" aria-hidden="true">
          {points.map((p) => (
            <div key={p.month} title={`${p.month}: ${formatQuantity(p.value)} ${unit}`} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end">
              {p.value > 0 && <span className="text-xs tabular-nums text-muted">{points.length <= 12 ? formatQuantity(p.value) : ""}</span>}
              <div className="w-full max-w-9 rounded-t bg-brand transition group-hover:bg-ink" style={{ height: p.value ? `max(${(p.value / peak) * 82}%, 3px)` : 0 }} />
            </div>
          ))}
        </div>
      )}
      {peak > 0 && (
        <div className="mt-1 flex gap-1 text-xs sm:gap-1.5 text-muted" aria-hidden="true">
          {points.map((p, i) => <span key={p.month} className={clsx("flex min-w-0 flex-1 justify-center whitespace-nowrap", points.length <= 12 && i % 2 === 0 && "max-sm:invisible")}>{points.length <= 12 || i % 6 === 0 ? short(p.month) : ""}</span>)}
        </div>
      )}
    </figure>
  );
}
