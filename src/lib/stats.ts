import "server-only";
import { initiativeName } from "./initiatives";
import { and, count, countDistinct, eq, gte, lt, ne, sql, sum, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  activities,
  events,
  impactRecords,
  registrations,
  users,
  volunteerApplications,
  volunteerRecords,
  type Metric,
} from "@/db/schema";
import { METRIC_KEYS, TIME_ZONE, type Kind } from "./constants";
import { parseLocal, toDateInputValue } from "./time";

const one = async (query: Promise<{ n: number }[]>) => (await query)[0].n;
const zone = sql.raw(`'${TIME_ZONE.replace(/[^\w/+-]/g, "")}'`);

/** Totals for every metric, zero when nothing has been recorded. */
export async function getImpactTotals(eventId?: string): Promise<Record<Metric, number>> {
  const rows = await db
    .select({ metric: impactRecords.metric, total: sum(impactRecords.quantity).mapWith(Number) })
    .from(impactRecords)
    .where(eventId ? eq(impactRecords.eventId, eventId) : undefined)
    .groupBy(impactRecords.metric);
  const totals = Object.fromEntries(METRIC_KEYS.map((m) => [m, 0])) as Record<Metric, number>;
  for (const row of rows) totals[row.metric] = row.total;
  return totals;
}

const countAttendance = (kind?: Kind) =>
  one(
    db
      .select({ n: count() })
      .from(volunteerRecords)
      .innerJoin(events, eq(events.id, volunteerRecords.eventId))
      .innerJoin(activities, eq(activities.id, events.activityId))
      .where(and(eq(volunteerRecords.attended, true), kind ? eq(activities.kind, kind) : undefined)),
  );

export async function getAdminStats() {
  const [
    totalUsers,
    volunteers,
    coordinators,
    totalEvents,
    completedEvents,
    totalRegistrations,
    bloodRegistrations,
    trainingParticipants,
    impact,
  ] = await Promise.all([
    one(db.select({ n: count() }).from(users)),
    one(db.select({ n: count() }).from(volunteerApplications).where(eq(volunteerApplications.status, "approved"))),
    one(db.select({ n: count() }).from(users).where(and(eq(users.role, "coordinator"), eq(users.isActive, true)))),
    one(db.select({ n: count() }).from(events)),
    one(db.select({ n: count() }).from(events).where(eq(events.status, "completed"))),
    one(db.select({ n: count() }).from(registrations).where(ne(registrations.status, "cancelled"))),
    one(
      db
        .select({ n: count() })
        .from(registrations)
        .innerJoin(events, eq(events.id, registrations.eventId))
        .innerJoin(activities, eq(activities.id, events.activityId))
        .where(and(eq(activities.kind, "blood_donation"), inArray(registrations.status, ["pending", "approved"]))),
    ),
    countAttendance("water_harvesting"),
    getImpactTotals(),
  ]);
  return {
    totalUsers,
    volunteers,
    coordinators,
    totalEvents,
    completedEvents,
    totalRegistrations,
    bloodRegistrations,
    trainingParticipants,
    plasticKg: impact.plastic_collected_kg,
    clothesCollected: impact.clothes_collected,
    treesDistributed: impact.trees_distributed,
  };
}

/** Figures shown publicly. Attendance counts only people a coordinator marked present. */
export async function getPublicImpact() {
  const [totals, volunteers, eventsCompleted, bloodParticipants, trainingParticipants, hours, people] = await Promise.all([
    getImpactTotals(),
    one(db.select({ n: count() }).from(volunteerApplications).where(eq(volunteerApplications.status, "approved"))),
    one(db.select({ n: count() }).from(events).where(eq(events.status, "completed"))),
    countAttendance("blood_donation"),
    countAttendance("water_harvesting"),
    one(db.select({ n: sql<number>`coalesce(sum(${volunteerRecords.hours}), 0)`.mapWith(Number) }).from(volunteerRecords)),
    one(
      db.select({ n: countDistinct(volunteerRecords.userId) }).from(volunteerRecords).where(eq(volunteerRecords.attended, true)),
    ),
  ]);
  return { totals, volunteers, eventsCompleted, bloodParticipants, trainingParticipants, hours, people };
}

export async function getCategoryBreakdown(metric: Metric) {
  return db
    .select({
      category: sql<string>`coalesce(${impactRecords.category}, 'Unsorted')`,
      total: sum(impactRecords.quantity).mapWith(Number),
    })
    .from(impactRecords)
    .where(eq(impactRecords.metric, metric))
    .groupBy(sql`1`)
    .orderBy(sql`2 desc`);
}

/* Reports ------------------------------------------------------------------ */

export type MonthlyRow = {
  month: string;
  volunteerRegistrations: number;
  eventRegistrations: number;
  eventAttendance: number;
  plasticKg: number;
  clothesCollected: number;
  treesDistributed: number;
  trainingParticipants: number;
  bloodParticipants: number;
};

export const REPORT_COLUMNS: { key: Exclude<keyof MonthlyRow, "month">; label: string; short: string; unit: string }[] = [
  { key: "volunteerRegistrations", label: "Volunteer registrations", short: "Volunteers", unit: "people" },
  { key: "eventRegistrations", label: "Event registrations", short: "Registrations", unit: "registrations" },
  { key: "eventAttendance", label: "Event participation", short: "Attended", unit: "attended" },
  { key: "plasticKg", label: "Plastic collected", short: "Plastic (kg)", unit: "kg" },
  { key: "clothesCollected", label: "Clothes collected", short: "Clothes", unit: "pieces" },
  { key: "treesDistributed", label: "Trees distributed", short: "Trees", unit: "saplings" },
  { key: "trainingParticipants", label: "Water harvesting training", short: "Training", unit: "participants" },
  { key: "bloodParticipants", label: "Blood donation camps", short: "Blood camps", unit: "participants" },
];

const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};

/** Defaults to the last 12 months; never returns more than five years. */
export function resolveRange(from?: string, to?: string) {
  const current = toDateInputValue(new Date()).slice(0, 7);
  let end = to ?? current;
  let start = from ?? shiftMonth(end, -11);
  if (start > end) [start, end] = [end, start];
  if (start < shiftMonth(end, -59)) start = shiftMonth(end, -59);
  return { from: start, to: end };
}

export async function getMonthlyReport(range: { from: string; to: string }): Promise<MonthlyRow[]> {
  const start = parseLocal(`${range.from}-01`);
  const end = parseLocal(`${shiftMonth(range.to, 1)}-01`);
  const monthOf = (column: Parameters<typeof gte>[0]) => sql<string>`to_char(${column} at time zone ${zone}, 'YYYY-MM')`;

  const [applications, signups, attendance, impact] = await Promise.all([
    db
      .select({ month: monthOf(volunteerApplications.createdAt), n: count() })
      .from(volunteerApplications)
      .where(and(gte(volunteerApplications.createdAt, start), lt(volunteerApplications.createdAt, end)))
      .groupBy(sql`1`),
    db
      .select({ month: monthOf(registrations.createdAt), n: count() })
      .from(registrations)
      .where(
        and(gte(registrations.createdAt, start), lt(registrations.createdAt, end), ne(registrations.status, "cancelled")),
      )
      .groupBy(sql`1`),
    db
      .select({ month: monthOf(events.startsAt), kind: activities.kind, n: count() })
      .from(volunteerRecords)
      .innerJoin(events, eq(events.id, volunteerRecords.eventId))
      .innerJoin(activities, eq(activities.id, events.activityId))
      .where(and(eq(volunteerRecords.attended, true), gte(events.startsAt, start), lt(events.startsAt, end)))
      .groupBy(sql`1`, activities.kind),
    db
      .select({
        month: monthOf(impactRecords.recordedOn),
        metric: impactRecords.metric,
        n: sum(impactRecords.quantity).mapWith(Number),
      })
      .from(impactRecords)
      .where(and(gte(impactRecords.recordedOn, start), lt(impactRecords.recordedOn, end)))
      .groupBy(sql`1`, impactRecords.metric),
  ]);

  const rows: MonthlyRow[] = [];
  for (let month = range.from; month <= range.to; month = shiftMonth(month, 1)) {
    const attended = attendance.filter((r) => r.month === month);
    const metric = (m: Metric) => impact.find((r) => r.month === month && r.metric === m)?.n ?? 0;
    const kind = (k: Kind) => attended.find((r) => r.kind === k)?.n ?? 0;
    rows.push({
      month,
      volunteerRegistrations: applications.find((r) => r.month === month)?.n ?? 0,
      eventRegistrations: signups.find((r) => r.month === month)?.n ?? 0,
      eventAttendance: attended.reduce((total, r) => total + r.n, 0),
      plasticKg: metric("plastic_collected_kg"),
      clothesCollected: metric("clothes_collected"),
      treesDistributed: metric("trees_distributed"),
      trainingParticipants: kind("water_harvesting"),
      bloodParticipants: kind("blood_donation"),
    });
  }
  return rows;
}

export function sumReport(rows: MonthlyRow[]) {
  return Object.fromEntries(
    REPORT_COLUMNS.map(({ key }) => [key, Math.round(rows.reduce((t, r) => t + r[key], 0) * 100) / 100]),
  ) as Omit<MonthlyRow, "month">;
}

/** Attendance per event within the range, for the participation table. */
export async function getEventParticipation(range: { from: string; to: string }) {
  const start = parseLocal(`${range.from}-01`);
  const end = parseLocal(`${shiftMonth(range.to, 1)}-01`);
  const rows = await db
    .select({
      id: events.id,
      title: events.title,
      startsAt: events.startsAt,
      status: events.status,
      activity: activities.title,
      capacity: events.capacity,
      registered: sql<number>`count(${registrations.id}) filter (where ${registrations.status} in ('pending','approved'))`.mapWith(Number),
      attended: sql<number>`count(${volunteerRecords.id}) filter (where ${volunteerRecords.attended})`.mapWith(Number),
    })
    .from(events)
    .innerJoin(activities, eq(activities.id, events.activityId))
    .leftJoin(registrations, eq(registrations.eventId, events.id))
    .leftJoin(volunteerRecords, eq(volunteerRecords.registrationId, registrations.id))
    .where(and(gte(events.startsAt, start), lt(events.startsAt, end), ne(events.status, "draft")))
    .groupBy(events.id, activities.title)
    .orderBy(events.startsAt);
  return rows.map((r) => ({ ...r, activity: initiativeName(r.activity) }));
}
