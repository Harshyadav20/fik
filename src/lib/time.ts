import { TIME_ZONE } from "./constants";

type DateLike = Date | string;
const LOCALE = "en-IN";

const format = (value: DateLike, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, ...options }).format(new Date(value));

export const formatDate = (d: DateLike) => format(d, { day: "numeric", month: "short", year: "numeric" });
export const formatLongDate = (d: DateLike) =>
  format(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const formatTime = (d: DateLike) => format(d, { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "\u00a0"); // keeps "7:00 am" on one line
export const formatDateTime = (d: DateLike) => `${formatDate(d)}, ${formatTime(d)}`;
export const dayOf = (d: DateLike) => format(d, { day: "numeric" });
/** "2026-12" becomes "Dec 2026". */
export const formatMonth = (month: string) => format(`${month}-15T00:00:00Z`, { month: "short", year: "numeric" });
export const monthOf = (d: DateLike) => format(d, { month: "short" });

export function formatRange(start: DateLike, end: DateLike) {
  return formatDate(start) === formatDate(end)
    ? `${formatDate(start)}, ${formatTime(start)} – ${formatTime(end)}`
    : `${formatDateTime(start)} – ${formatDateTime(end)}`;
}

/** Parts of an instant as they read on a clock in the site's time zone. */
function wallClock(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}`;
}

/** Value for a `datetime-local` input. */
export const toInputValue = (date: DateLike) => wallClock(new Date(date)).slice(0, 16);
export const toDateInputValue = (date: DateLike) => wallClock(new Date(date)).slice(0, 10);

/**
 * Reads `2026-01-31T09:30` as a time in the site's zone, whatever zone the server
 * or the browser is in.
 */
export function parseLocal(value: string): Date {
  const asUtc = new Date(`${value.length === 10 ? `${value}T00:00` : value}Z`);
  if (Number.isNaN(asUtc.getTime())) return asUtc;
  const offset = new Date(`${wallClock(asUtc)}Z`).getTime() - asUtc.getTime();
  return new Date(asUtc.getTime() - offset);
}
