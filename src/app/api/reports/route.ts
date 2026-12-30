import { authRoute, parseQuery } from "@/lib/api";
import { getAdminStats, getEventParticipation, getMonthlyReport, resolveRange, sumReport } from "@/lib/stats";
import { reportRangeSchema } from "@/lib/validators";

export const GET = authRoute(["super_admin"], async ({ req }) => {
  const query = parseQuery(req, reportRangeSchema);
  const range = resolveRange(query.from, query.to);
  const [stats, months, participation] = await Promise.all([
    getAdminStats(),
    getMonthlyReport(range),
    getEventParticipation(range),
  ]);
  return { range, stats, months, totals: sumReport(months), participation };
});
