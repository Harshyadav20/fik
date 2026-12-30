import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { EventTable } from "@/components/app/event-table";
import { RegistrationTable } from "@/components/app/registration-table";
import { EmptyState, PageHeader, Section, StatGrid, buttonClass } from "@/components/ui";
import { requireCoordinator } from "@/lib/auth";
import { getManagedEvents, getManagedRegistrations } from "@/lib/queries";
import { db } from "@/db";
import { events, impactRecords, volunteerRecords } from "@/db/schema";

export const metadata = { title: "Coordinator dashboard" };

export default async function CoordinatorPage() {
  const user = await requireCoordinator();
  const [mine, pending, attended, results] = await Promise.all([
    getManagedEvents(user.id),
    getManagedRegistrations({ coordinatorId: user.id, status: "pending", limit: 5 }),
    db.$count(
      db.select({ id: volunteerRecords.id }).from(volunteerRecords).innerJoin(events, eq(events.id, volunteerRecords.eventId)).where(and(eq(events.coordinatorId, user.id), eq(volunteerRecords.attended, true))).as("attended"),
    ),
    db.select({ id: impactRecords.id }).from(impactRecords).innerJoin(events, eq(events.id, impactRecords.eventId)).where(eq(events.coordinatorId, user.id)).orderBy(desc(impactRecords.createdAt)),
  ]);
  const now = new Date();
  const upcoming = mine.filter((e) => e.status === "published" && e.endsAt > now).reverse();
  const toClose = mine.filter((e) => e.status === "published" && e.endsAt <= now);
  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(" ")[0]}`} description="Your events, new registrations and results." actions={<Link href="/coordinator/events/new" className={buttonClass("primary")}>Create event</Link>} />
      <div className="mb-9"><StatGrid items={[
        { label: "Assigned events", value: mine.length, href: "/coordinator/events" },
        { label: "Registrations to review", value: pending.total, href: "/coordinator/registrations?status=pending" },
        { label: "People who attended", value: attended },
        { label: "Results recorded", value: results.length },
      ]} /></div>
      {toClose.length > 0 && <Section title="Ready to complete" description="These events have ended. Record attendance and results, then mark them completed."><EventTable rows={toClose} base="/coordinator/events" empty={null} /></Section>}
      <Section title="Registrations to review" actions={<Link className="link" href="/coordinator/registrations">All registrations</Link>}>
        <RegistrationTable rows={pending.rows} eventLink="/coordinator/events" empty={<EmptyState title="No registrations to review">New registrations for your events will appear here.</EmptyState>} />
      </Section>
      <Section title="Upcoming events">
        <EventTable rows={upcoming.slice(0, 6)} base="/coordinator/events" empty={<EmptyState title="No upcoming events" action={<Link href="/coordinator/events/new" className={buttonClass("secondary")}>Create event</Link>}>Create an event and publish it to open registration.</EmptyState>} />
      </Section>
    </>
  );
}
