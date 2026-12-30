import { authRoute, parseQuery } from "@/lib/api";
import { audit } from "@/lib/audit";
import { toCsv } from "@/lib/csv";
import { reportPdf } from "@/lib/pdf";
import { REPORT_COLUMNS, getEventParticipation, getMonthlyReport, resolveRange, sumReport } from "@/lib/stats";
import { toDateInputValue } from "@/lib/time";
import { reportRangeSchema } from "@/lib/validators";

export const GET = authRoute(["super_admin"], async ({ req, user }) => {
  const query = parseQuery(req, reportRangeSchema);
  const range = resolveRange(query.from, query.to);
  const [months, participation] = await Promise.all([getMonthlyReport(range), getEventParticipation(range)]);
  await audit(user.id, "export", "report", null, { ...range, format: query.format });

  const headers = (type: string) => ({
    "Content-Type": type,
    "Content-Disposition": `attachment; filename="ecocare-report-${range.from}-to-${range.to}.${query.format}"`,
    "Cache-Control": "private, no-store",
  });
  if (query.format === "pdf") {
    return new Response(Buffer.from(await reportPdf(range, months, participation)), { headers: headers("application/pdf") });
  }

  const totals = sumReport(months);
  const csv = toCsv([
    ["Month", ...REPORT_COLUMNS.map((c) => `${c.label} (${c.unit})`)],
    ...months.map((m) => [m.month, ...REPORT_COLUMNS.map((c) => m[c.key])]),
    ["Total", ...REPORT_COLUMNS.map((c) => totals[c.key])],
    [],
    ["Event date", "Event", "Activity", "Status", "Capacity", "Registered", "Attended"],
    ...participation.map((e) => [
      toDateInputValue(e.startsAt), e.title, e.activity, e.status, e.capacity, e.registered, e.attended,
    ]),
  ]);
  return new Response(csv, { headers: headers("text/csv; charset=utf-8") });
});
