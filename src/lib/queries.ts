import "server-only";
import { and, asc, count, desc, eq, gt, ilike, inArray, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { activities, collectionCentres, events, gallery, notifications, registrations, users } from "@/db/schema";
import { initiativeName, initiativePhoto, presentInitiative } from "@/lib/initiatives";
import type { Option } from "@/lib/options";

/** Seats held per event, joined into listings. */
const heldSeats = sql<number>`(
  select count(*) from ${registrations}
  where ${registrations.eventId} = ${events.id} and ${registrations.status} in ('pending', 'approved')
)`.mapWith(Number);

const eventCard = {
  id: events.id,
  slug: events.slug,
  title: events.title,
  venue: events.venue,
  location: events.location,
  startsAt: events.startsAt,
  endsAt: events.endsAt,
  capacity: events.capacity,
  status: events.status,
  imageUrl: events.imageUrl,
  activityTitle: activities.title,
  activityImage: activities.imageUrl,
  kind: activities.kind,
  taken: heldSeats,
};

export type EventCardData = Awaited<ReturnType<typeof listEvents>>[number];

async function listEvents(where: SQL | undefined, order: SQL, limit: number) {
  const rows = await db
    .select(eventCard)
    .from(events)
    .innerJoin(activities, eq(activities.id, events.activityId))
    .where(where)
    .orderBy(order)
    .limit(limit);
  return rows.map((r) => ({ ...r, activityTitle: initiativeName(r.activityTitle), activityImage: initiativePhoto(r.activityImage) }));
}

export const getUpcomingEvents = ({ activityId, limit = 60 }: { activityId?: string; limit?: number } = {}) =>
  listEvents(
    and(eq(events.status, "published"), gt(events.startsAt, new Date()), activityId ? eq(events.activityId, activityId) : undefined),
    asc(events.startsAt),
    limit,
  );

export const getPastEvents = ({ activityId, limit = 12 }: { activityId?: string; limit?: number } = {}) =>
  listEvents(
    and(
      or(eq(events.status, "completed"), and(eq(events.status, "published"), lte(events.startsAt, new Date()))),
      activityId ? eq(events.activityId, activityId) : undefined,
    ),
    desc(events.startsAt),
    limit,
  );

export const getManagedEvents = (coordinatorId?: string, { status, limit = 200 }: { status?: string; limit?: number } = {}) =>
  listEvents(
    and(
      coordinatorId ? eq(events.coordinatorId, coordinatorId) : undefined,
      status ? sql`${events.status}::text = ${status}` : undefined,
    ),
    desc(events.startsAt),
    limit,
  );

export async function getEventBySlug(slug: string) {
  const event = await db.query.events.findFirst({
    where: and(eq(events.slug, slug), inArray(events.status, ["published", "completed", "cancelled"])),
    with: { activity: true, coordinator: { columns: { name: true } } },
  });
  return event && { ...event, activity: presentInitiative(event.activity) };
}

export const getPublishedActivities = async () =>
  (await db.select().from(activities).where(eq(activities.isPublished, true)).orderBy(asc(activities.sortOrder), asc(activities.title))).map(presentInitiative);

export async function getGallery({ activityId, type, limit = 60 }: { activityId?: string; type?: "photo" | "video"; limit?: number } = {}) {
  const rows = await db.query.gallery.findMany({
    where: and(
      eq(gallery.isPublished, true),
      activityId ? eq(gallery.activityId, activityId) : undefined,
      type ? eq(gallery.type, type) : undefined,
    ),
    with: { activity: { columns: { title: true } } },
    orderBy: desc(gallery.createdAt),
    limit,
  });
  return rows.map((r) => ({ ...r, activity: r.activity && { ...r.activity, title: initiativeName(r.activity.title) } }));
}

export const getCentres = (accepts?: "plastic" | "clothes") =>
  db
    .select()
    .from(collectionCentres)
    .where(
      and(
        eq(collectionCentres.isActive, true),
        accepts === "plastic" ? eq(collectionCentres.acceptsPlastic, true) : undefined,
        accepts === "clothes" ? eq(collectionCentres.acceptsClothes, true) : undefined,
      ),
    )
    .orderBy(asc(collectionCentres.name));

export async function countUnread(userId: string) {
  const [row] = await db
    .select({ n: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return row.n;
}

/* Options for select inputs ------------------------------------------------ */

export async function activityOptions(): Promise<Option[]> {
  const rows = await db.select({ value: activities.id, label: activities.title }).from(activities).orderBy(asc(activities.sortOrder));
  return rows.map((r) => ({ ...r, label: initiativeName(r.label) }));
}

export async function coordinatorOptions(): Promise<Option[]> {
  return db
    .select({ value: users.id, label: users.name })
    .from(users)
    .where(and(inArray(users.role, ["coordinator", "super_admin"]), eq(users.isActive, true)))
    .orderBy(asc(users.name));
}

/** Registrations across events, for a coordinator's events or, without one, every event. */
export async function getManagedRegistrations({ coordinatorId, status, eventId, q, page = 1, limit = 20 }: {
  coordinatorId?: string; status?: string; eventId?: string; q?: string; page?: number; limit?: number;
}) {
  const where = and(
    coordinatorId
      ? inArray(registrations.eventId, db.select({ id: events.id }).from(events).where(eq(events.coordinatorId, coordinatorId)))
      : undefined,
    eventId ? eq(registrations.eventId, eventId) : undefined,
    status ? sql`${registrations.status}::text = ${status}` : undefined,
    q
      ? inArray(
          registrations.userId,
          db.select({ id: users.id }).from(users).where(or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`))),
        )
      : undefined,
  );
  const [rows, total] = await Promise.all([
    db.query.registrations.findMany({
      where,
      with: {
        user: { columns: { name: true, email: true }, with: { profile: { columns: { phone: true } } } },
        event: { columns: { id: true, title: true, startsAt: true, status: true }, with: { activity: { columns: { kind: true } } } },
        attendance: { columns: { attended: true, hours: true } },
      },
      orderBy: desc(registrations.createdAt),
      limit,
      offset: (page - 1) * limit,
    }),
    db.$count(registrations, where),
  ]);
  return { rows, total };
}
