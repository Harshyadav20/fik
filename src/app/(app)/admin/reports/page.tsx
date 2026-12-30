import { Download } from "lucide-react";
import { MonthChart } from "@/components/app/month-chart";
import { DataTable, EmptyState, Filters, PageHeader, Section, StatusBadge, buttonClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatQuantity } from "@/lib/constants";
import { REPORT_COLUMNS, getEventParticipation, getMonthlyReport, resolveRange, sumReport } from "@/lib/stats";
import { formatDate, formatMonth } from "@/lib/time";
import { reportRangeSchema } from "@/lib/validators";

export const metadata = { title: "Reports and analytics" };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  await requireAdmin();
  const { from, to } = await searchParams;
  const parsed = reportRangeSchema.safeParse({ from: from || undefined, to: to || undefined });
  const range = parsed.success ? resolveRange(parsed.data.from, parsed.data.to) : resolveRange();
  const [months, participation] = await Promise.all([getMonthlyReport(range), getEventParticipation(range)]);
  const totals = sumReport(months);
  const exportUrl = (format: string) => `/api/reports/export?from=${range.from}&to=${range.to}&format=${format}`;
  return (
    <>
      <PageHeader title="Reports and analytics" description="Monthly results and participation, based on confirmed attendance and received donations." actions={
        <>
          <a href={exportUrl("csv")} className={buttonClass("secondary")}><Download className="size-4" aria-hidden="true" />Export CSV</a>
          <a href={exportUrl("pdf")} className={buttonClass("secondary")}><Download className="size-4" aria-hidden="true" />Export PDF</a>
        </>
      } />
      <Filters action="/admin/reports">
        <label className="text-sm font-medium">From<input type="month" name="from" defaultValue={range.from} className="control mt-1" /></label>
        <label className="text-sm font-medium">To<input type="month" name="to" defaultValue={range.to} className="control mt-1" /></label>
      </Filters>
      <div className="mb-9 mt-6 grid gap-5 lg:grid-cols-2">
        {REPORT_COLUMNS.map((c) => <MonthChart key={c.key} title={c.label} unit={c.unit} total={totals[c.key]} points={months.map((m) => ({ month: m.month, value: m[c.key] }))} />)}
      </div>
      <Section title="Month by month">
        <DataTable
          caption="Monthly figures"
          rows={[...months.map((m) => ({ ...m, id: m.month })), { ...totals, month: "Total", id: "total" }]}
          empty={null}
          columns={[
            { header: "Month", cell: (m) => <b className="whitespace-nowrap">{m.id === "total" ? m.month : formatMonth(m.month)}</b> },
            ...REPORT_COLUMNS.map((c) => ({ header: c.short, className: "tabular-nums", cell: (m: Record<(typeof c)["key"], number> & { id: string }) => m.id === "total" ? <b>{formatQuantity(m[c.key])}</b> : formatQuantity(m[c.key]) })),
          ]}
        />
      </Section>
      <Section title="Event participation">
        <DataTable
          caption="Participation by event"
          rows={participation}
          empty={<EmptyState title="No events in this period">Choose a wider date range to see more.</EmptyState>}
          columns={[
            { header: "Event", cell: (e) => <><b>{e.title}</b><p className="text-sm text-muted">{e.activity}</p></> },
            { header: "Date", cell: (e) => formatDate(e.startsAt) },
            { header: "Status", cell: (e) => <StatusBadge status={e.status} /> },
            { header: "Capacity", cell: (e) => e.capacity },
            { header: "Registered", cell: (e) => e.registered },
            { header: "Attended", cell: (e) => e.attended },
          ]}
        />
      </Section>
    </>
  );
}
