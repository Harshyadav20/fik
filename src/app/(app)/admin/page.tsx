import { eq, isNull } from "drizzle-orm";
import { CalendarPlus, ChevronRight, CircleCheck } from "lucide-react";
import Link from "next/link";
import { EventTable } from "@/components/app/event-table";
import { MonthChart } from "@/components/app/month-chart";
import { RegistrationTable } from "@/components/app/registration-table";
import { EmptyState, PageHeader, Section, StatGrid, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { certificates, contactMessages, donations, ngoCertificates, ngos, volunteerApplications } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatQuantity as n } from "@/lib/constants";
import { getManagedRegistrations, getUpcomingEvents } from "@/lib/queries";
import { getAdminStats, getMonthlyReport, resolveRange, sumReport } from "@/lib/stats";

export const metadata = { title: "Admin overview" };

export default async function AdminPage() {
  await requireAdmin();
  const [stats, months, upcoming, pending, applications, pledges, certs, messages, newNgos, ngoCerts] = await Promise.all([
    getAdminStats(),
    getMonthlyReport(resolveRange()),
    getUpcomingEvents({ limit: 5 }),
    getManagedRegistrations({ status: "pending", limit: 5 }),
    db.$count(volunteerApplications, eq(volunteerApplications.status, "pending")),
    db.$count(donations, eq(donations.status, "pledged")),
    db.$count(certificates, eq(certificates.status, "pending")),
    db.$count(contactMessages, isNull(contactMessages.handledAt)),
    db.$count(ngos, eq(ngos.status, "pending")),
    db.$count(ngoCertificates, eq(ngoCertificates.status, "pending")),
  ]);
  const totals = sumReport(months);
  const todo = [
    [applications, "volunteer application", "/admin/volunteers?status=pending"],
    [pending.total, "registration to review", "/admin/registrations?status=pending"],
    [pledges, "donation to receive", "/admin/donations?status=pledged"],
    [certs, "certificate to approve", "/admin/certificates?status=pending"],
    [newNgos, "NGO to approve", "/admin/ngos"],
    [ngoCerts, "NGO certificate to approve", "/admin/ngo-certificates"],
    [messages, "unanswered message", "/admin/messages"],
  ].filter(([amount]) => Number(amount) > 0) as [number, string, string][];
  const plural = (amount: number, text: string) => amount === 1 ? text : text.includes(" to ") ? text.replace(" to ", "s to ") : `${text}s`;

  return (
    <>
      <PageHeader title="Overview" description="Pending decisions, upcoming events and activity across EcoCare Mission." actions={<><Link href="/admin/reports" className={buttonClass("secondary")}>View reports</Link><Link href="/admin/events/new" className={buttonClass("primary")}>Create event</Link></>} />
      <div className="mb-9"><StatGrid items={[
        { label: "Registered users", value: n(stats.totalUsers), href: "/admin/users" },
        { label: "Approved volunteers", value: n(stats.volunteers), href: "/admin/volunteers" },
        { label: "Active coordinators", value: n(stats.coordinators), href: "/admin/coordinators" },
        { label: "Total events", value: n(stats.totalEvents), href: "/admin/events" },
        { label: "Registrations", value: n(stats.totalRegistrations), href: "/admin/registrations" },
      ]} /></div>
      <div className="grid gap-x-6 xl:grid-cols-[1fr_1.6fr]">
        <Section title="Action needed">
          {todo.length > 0 ? (
            <ul className="card divide-y divide-line overflow-hidden">
              {todo.map(([amount, text, href]) => (
                <li key={text}><Link href={href} className="group flex min-h-14 items-center gap-3.5 px-4 py-2.5 transition-colors hover:bg-canvas"><b className="grid h-8 min-w-8 place-items-center rounded-md bg-marigold-tint px-2 tabular-nums text-[#7a4a00]">{amount}</b><span className="flex-1 font-semibold">{plural(amount, text)}</span><ChevronRight className="size-5 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></Link></li>
              ))}
            </ul>
          ) : <EmptyState icon={CircleCheck} title="Everything is up to date">New applications, registrations and messages will appear here.</EmptyState>}
        </Section>
        <Section title="Upcoming events" actions={<Link className="link" href="/admin/events">View all</Link>}>
          <EventTable rows={upcoming} base="/admin/events" empty={<EmptyState icon={CalendarPlus} title="No upcoming events" action={<Link href="/admin/events/new" className={buttonClass("secondary")}>Create event</Link>}>Create an event and publish it to open registration.</EmptyState>} />
        </Section>
      </div>
      <Section title="Registrations to review" actions={<Link className="link" href="/admin/registrations">View all</Link>}>
        <RegistrationTable rows={pending.rows} eventLink="/admin/events" empty={<EmptyState icon={CircleCheck} title="No registrations to review">New event registrations will appear here for approval.</EmptyState>} />
      </Section>
      <Section title="Recorded results" description="Totals from completed events and received donations.">
        <StatGrid items={[
          { label: "Events completed", value: n(stats.completedEvents), href: "/admin/events?status=completed" },
          { label: "Plastic collected (kg)", value: n(stats.plasticKg) },
          { label: "Clothing collected (pieces)", value: n(stats.clothesCollected) },
          { label: "Saplings handed out", value: n(stats.treesDistributed) },
          { label: "Blood camp registrations", value: n(stats.bloodRegistrations) },
          { label: "Workshop participants", value: n(stats.trainingParticipants) },
        ]} />
      </Section>
      <Section title="Last 12 months" actions={<Link className="link" href="/admin/reports">Open full report</Link>}>
        <div className="grid gap-5 lg:grid-cols-2">
          <MonthChart title="Volunteer registrations" unit="people" total={totals.volunteerRegistrations} points={months.map((m) => ({ month: m.month, value: m.volunteerRegistrations }))} />
          <MonthChart title="Event participation" unit="attended" total={totals.eventAttendance} points={months.map((m) => ({ month: m.month, value: m.eventAttendance }))} />
        </div>
      </Section>
    </>
  );
}
