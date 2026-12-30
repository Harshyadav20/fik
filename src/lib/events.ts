import "server-only";
import { and, count, eq, inArray, ne } from "drizzle-orm";
import { db, type Executor } from "@/db";
import {
  activities,
  certificates,
  events,
  impactRecords,
  registrations,
  users,
  volunteerRecords,
  type EventRow,
} from "@/db/schema";
import { ApiError, forbidden, notFound } from "./api";
import { notify } from "./audit";
import { formatDate, formatRange } from "./time";
import type { SessionUser } from "./session";

/** Pending and approved registrations both hold a seat. */
export const SEAT_HOLDING = ["pending", "approved"] as const;

export const canManage = (user: SessionUser, event: Pick<EventRow, "coordinatorId">) =>
  user.role === "super_admin" || (user.role === "coordinator" && event.coordinatorId === user.id);

/** Locks the event row, so seat counts cannot change until the transaction ends. */
async function lockEvent(tx: Executor, eventId: string) {
  const [event] = await tx.select().from(events).where(eq(events.id, eventId)).for("update");
  if (!event) throw notFound("Event");
  return event;
}

export async function getManagedEvent(user: SessionUser, eventId: string, tx: Executor = db) {
  const [event] = await tx.select().from(events).where(eq(events.id, eventId));
  if (!event) throw notFound("Event");
  if (!canManage(user, event)) throw forbidden();
  return event;
}

export async function seatsTaken(eventId: string, tx: Executor = db) {
  const [row] = await tx
    .select({ n: count() })
    .from(registrations)
    .where(and(eq(registrations.eventId, eventId), inArray(registrations.status, [...SEAT_HOLDING])));
  return row.n;
}

type RegistrationInput = {
  eventId: string;
  role: "participant" | "volunteer";
  bloodGroup?: string | null;
  saplings?: number | null;
  note?: string | null;
};

export async function registerForEvent(user: SessionUser, input: RegistrationInput) {
  return db.transaction(async (tx) => {
    const event = await lockEvent(tx, input.eventId);
    if (event.status === "draft") throw notFound("Event");
    if (event.status !== "published" || event.startsAt <= new Date()) {
      throw new ApiError(409, "Registration for this event is closed.");
    }

    const [existing] = await tx
      .select()
      .from(registrations)
      .where(and(eq(registrations.userId, user.id), eq(registrations.eventId, event.id)));
    if (existing?.status === "rejected") {
      throw new ApiError(409, "Your registration was declined. Please contact us if you think this is a mistake.");
    }
    if (existing && existing.status !== "cancelled") throw new ApiError(409, "You are already registered for this event.");
    if ((await seatsTaken(event.id, tx)) >= event.capacity) throw new ApiError(409, "This event is full.");

    const [activity] = await tx.select({ kind: activities.kind }).from(activities).where(eq(activities.id, event.activityId));
    const values = {
      role: input.role,
      note: input.note ?? null,
      status: "pending" as const,
      reviewedAt: null,
      reviewedById: null,
      details: {
        ...(activity.kind === "blood_donation" && input.bloodGroup ? { bloodGroup: input.bloodGroup } : {}),
        ...(activity.kind === "tree_distribution" && input.role === "participant"
          ? { saplings: input.saplings ?? 1 }
          : {}),
      },
    };
    const [registration] = existing
      ? await tx.update(registrations).set(values).where(eq(registrations.id, existing.id)).returning()
      : await tx.insert(registrations).values({ ...values, userId: user.id, eventId: event.id }).returning();

    if (event.coordinatorId) {
      await notify(
        event.coordinatorId,
        {
          title: "New registration",
          body: `${user.name} registered for ${event.title}.`,
          link: `/coordinator/events/${event.id}`,
        },
        tx,
      );
    }
    return registration;
  });
}

async function findRegistration(id: string, tx: Executor = db) {
  const [row] = await tx.select().from(registrations).where(eq(registrations.id, id));
  if (!row) throw notFound("Registration");
  return row;
}

/** Volunteers may cancel their own registration; managers approve or reject. */
export async function changeRegistration(
  user: SessionUser,
  registrationId: string,
  status: "approved" | "rejected" | "cancelled",
) {
  const { eventId } = await findRegistration(registrationId);
  return db.transaction(async (tx) => {
    const event = await lockEvent(tx, eventId);
    const registration = await findRegistration(registrationId, tx);
    const isOwner = registration.userId === user.id;

    if (status === "cancelled") {
      if (!isOwner) throw canManage(user, event) ? new ApiError(422, "Reject the registration instead.") : notFound("Registration");
    } else if (!canManage(user, event)) {
      throw isOwner ? forbidden() : notFound("Registration");
    }
    if (registration.status === status) return registration;

    const [attendance] = await tx
      .select({ id: volunteerRecords.id })
      .from(volunteerRecords)
      .where(eq(volunteerRecords.registrationId, registration.id));
    if (attendance) throw new ApiError(409, "Attendance has already been recorded, so this cannot be changed.");

    if (status === "cancelled") {
      if (event.startsAt <= new Date()) throw new ApiError(409, "The event has started, so it can no longer be cancelled.");
      if (registration.status === "rejected") throw new ApiError(409, "This registration was declined.");
    } else {
      if (registration.status === "cancelled") throw new ApiError(409, "The participant cancelled this registration.");
      if (event.status === "cancelled") throw new ApiError(409, "This event was cancelled.");
      const holdsSeat = registration.status === "pending";
      if (status === "approved" && !holdsSeat && (await seatsTaken(event.id, tx)) >= event.capacity) {
        throw new ApiError(409, "This event is full. Raise the capacity or reject someone else first.");
      }
    }

    const review = status === "cancelled" ? {} : { reviewedById: user.id, reviewedAt: new Date() };
    const [updated] = await tx
      .update(registrations)
      .set({ status, ...review })
      .where(eq(registrations.id, registration.id))
      .returning();

    if (status !== "cancelled") {
      await notify(
        registration.userId,
        {
          title: status === "approved" ? "Registration approved" : "Registration declined",
          body:
            status === "approved"
              ? `You are confirmed for ${event.title} on ${formatRange(event.startsAt, event.endsAt)}.`
              : `Your registration for ${event.title} could not be accepted.`,
          link: "/dashboard/events",
        },
        tx,
      );
    }
    return updated;
  });
}

export async function recordAttendance(
  user: SessionUser,
  registrationId: string,
  input: { attended: boolean; hours?: number | null; saplings?: number | null },
) {
  const { eventId } = await findRegistration(registrationId);
  return db.transaction(async (tx) => {
    const event = await lockEvent(tx, eventId);
    if (!canManage(user, event)) throw forbidden();
    const registration = await findRegistration(registrationId, tx);
    if (registration.status !== "approved") throw new ApiError(409, "Approve the registration before recording attendance.");
    if (event.status === "cancelled") throw new ApiError(409, "This event was cancelled.");
    if (event.startsAt > new Date()) throw new ApiError(409, "Attendance can be recorded once the event has started.");

    if (!input.attended) {
      const [certificate] = await tx
        .select({ id: certificates.id })
        .from(certificates)
        .where(and(eq(certificates.registrationId, registration.id), ne(certificates.status, "revoked")));
      if (certificate) throw new ApiError(409, "Revoke this person's certificate before marking them absent.");
    }

    const plannedHours = Math.round(((event.endsAt.getTime() - event.startsAt.getTime()) / 3_600_000) * 10) / 10;
    const values = {
      attended: input.attended,
      hours: input.attended ? (input.hours ?? Math.min(plannedHours, 240)) : 0,
      recordedById: user.id,
    };
    const [record] = await tx
      .insert(volunteerRecords)
      .values({ ...values, registrationId: registration.id, userId: registration.userId, eventId: event.id })
      .onConflictDoUpdate({ target: volunteerRecords.registrationId, set: { ...values, updatedAt: new Date() } })
      .returning();

    // Sapling handovers feed the "trees distributed" total.
    const [activity] = await tx.select({ kind: activities.kind }).from(activities).where(eq(activities.id, event.activityId));
    if (activity.kind === "tree_distribution") {
      await tx.delete(impactRecords).where(eq(impactRecords.registrationId, registration.id));
      const saplings = input.attended ? (input.saplings ?? registration.details.saplings ?? 0) : 0;
      if (saplings > 0) {
        await tx.insert(impactRecords).values({
          metric: "trees_distributed",
          quantity: saplings,
          eventId: event.id,
          registrationId: registration.id,
          recordedOn: event.startsAt,
          recordedById: user.id,
        });
      }
    }
    return record;
  });
}

/** Tells everyone holding a seat about a cancellation or a change of time or place. */
export async function notifySeatHolders(event: EventRow, change: "cancelled" | "moved", tx: Executor = db) {
  const holders = await tx
    .select({ userId: registrations.userId })
    .from(registrations)
    .where(and(eq(registrations.eventId, event.id), inArray(registrations.status, [...SEAT_HOLDING])));
  await notify(
    holders.map((h) => h.userId),
    change === "cancelled"
      ? {
          title: "Event cancelled",
          body: `${event.title} on ${formatDate(event.startsAt)} has been cancelled.`,
          link: `/events/${event.slug}`,
        }
      : {
          title: "Event details changed",
          body: `${event.title} is now on ${formatRange(event.startsAt, event.endsAt)} at ${event.venue}.`,
          link: `/events/${event.slug}`,
        },
    tx,
  );
}

export async function updateEvent(
  user: SessionUser,
  eventId: string,
  patch: Partial<typeof events.$inferInsert>,
): Promise<EventRow> {
  return db.transaction(async (tx) => {
    const event = await lockEvent(tx, eventId);
    if (!canManage(user, event)) throw forbidden();
    if (user.role !== "super_admin") delete patch.coordinatorId;
    if (patch.coordinatorId) await assertCoordinator(patch.coordinatorId, tx);

    if (event.status === "cancelled") throw new ApiError(409, "A cancelled event cannot be edited. Create a new one instead.");
    const next = { ...event, ...patch } as EventRow;
    if (next.endsAt <= next.startsAt) {
      throw new ApiError(422, "Please check the highlighted fields.", { endsAt: "The end must be after the start." });
    }
    if (next.status === "completed" && next.startsAt > new Date()) {
      throw new ApiError(409, "An event can be marked completed only after it starts.");
    }
    if (patch.capacity !== undefined && patch.capacity < event.capacity) {
      const taken = await seatsTaken(event.id, tx);
      if (patch.capacity < taken) {
        throw new ApiError(422, "Please check the highlighted fields.", { capacity: `${taken} people already hold seats.` });
      }
    }
    if (event.status !== "draft" && patch.status === "draft" && (await seatsTaken(event.id, tx)) > 0) {
      throw new ApiError(409, "People have registered, so this event cannot be unpublished. Cancel it instead.");
    }

    const [updated] = await tx.update(events).set(patch).where(eq(events.id, event.id)).returning();
    if (updated.status === "cancelled") await notifySeatHolders(updated, "cancelled", tx);
    else if (
      updated.status === "published" &&
      (updated.startsAt.getTime() !== event.startsAt.getTime() || updated.venue !== event.venue)
    ) {
      await notifySeatHolders(updated, "moved", tx);
    }
    return updated;
  });
}

export async function assertCoordinator(userId: string, tx: Executor = db) {
  const [row] = await tx
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, userId), inArray(users.role, ["coordinator", "super_admin"]), eq(users.isActive, true)));
  if (!row) {
    throw new ApiError(422, "Please check the highlighted fields.", { coordinatorId: "Choose an active coordinator." });
  }
}
