import { and, desc, eq } from "drizzle-orm";
import { Circle, CircleCheck, Clock } from "lucide-react";
import Link from "next/link";
import { RegistrationList, getMyRegistrations } from "@/components/app/my-registrations";
import { NotificationList } from "@/components/app/notification-list";
import { EmptyState, PageHeader, Section, StatGrid, StatusBadge, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { certificates, notifications, profiles, volunteerApplications } from "@/db/schema";
import { requirePageUser } from "@/lib/auth";
import { formatQuantity } from "@/lib/constants";
import { DateTile } from "@/components/site/opportunity";
import { formatRange } from "@/lib/time";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requirePageUser();
  const [mine, application, profile, certs, notices] = await Promise.all([
    getMyRegistrations(user.id),
    db.query.volunteerApplications.findFirst({ where: eq(volunteerApplications.userId, user.id) }),
    db.query.profiles.findFirst({ where: eq(profiles.userId, user.id) }),
    db.$count(certificates, and(eq(certificates.userId, user.id), eq(certificates.status, "approved"))),
    db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(4),
  ]);
  const upcoming = mine.filter((r) => r.isUpcoming);
  const attended = mine.filter((r) => r.attendance?.attended);
  const next = upcoming.find((r) => !r.hasStarted && r.status !== "rejected");
  const todo: [done: boolean, label: string, href: string, action: string][] = [
    [true, "Create your account", "", ""],
    [!!profile?.city && !!profile?.phone, "Add your phone and city", "/dashboard/profile", "Complete profile"],
    [!!application, "Apply to volunteer", "/volunteer", "Start application"],
    [mine.length > 0, "Register for an event", "/events", "Find an event"],
  ];
  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(" ")[0]}`} description="Your upcoming events, volunteer application and certificates." actions={<Link href="/events" className={buttonClass("primary")}>Browse events</Link>} />

      {next && (
        <section className="on-dark mb-6 flex flex-wrap items-center gap-x-6 gap-y-5 rounded-2xl bg-ink p-5 text-white sm:p-7">
          <DateTile date={next.event.startsAt} />
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-white/80">Your next event</p>
            <h2 className="break-words text-xl sm:text-2xl">{next.event.title}</h2>
            <p className="mt-1 text-white/80">{formatRange(next.event.startsAt, next.event.endsAt)}, {next.event.venue}</p>
            <p className="mt-2 flex items-center gap-2 font-semibold">{next.status === "approved" ? <><CircleCheck className="size-5 text-marigold" aria-hidden="true" />Your place is confirmed</> : <><Clock className="size-5 text-marigold" aria-hidden="true" />Awaiting confirmation from the coordinator</>}</p>
          </div>
          <Link href={`/events/${next.event.slug}`} className={buttonClass("marigold")}>View event</Link>
        </section>
      )}

      {user.role === "volunteer" && todo.some(([done]) => !done) && (
        <section className="card mb-6 p-5 sm:p-6">
          <h2 className="text-xl">Complete your setup</h2>
          <ol className="mt-3 divide-y divide-line">
            {todo.map(([done, label, href, action]) => (
              <li key={label} className="flex min-h-14 items-center gap-3 py-2">
                {done ? <CircleCheck className="size-6 shrink-0 text-brand" aria-hidden="true" /> : <Circle className="size-6 shrink-0 text-muted" aria-hidden="true" />}
                <span className={done ? "text-muted" : "font-semibold"}>{label}{done && <span className="sr-only"> (done)</span>}</span>
                {!done && <Link href={href} className={buttonClass("secondary", "sm", "ml-auto")}>{action}</Link>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="mb-12">
        <StatGrid items={[
          { label: "Awaiting confirmation", value: upcoming.filter((r) => r.status === "pending").length, href: "/dashboard/events" },
          { label: "Confirmed places", value: upcoming.filter((r) => r.status === "approved").length, href: "/dashboard/events" },
          { label: "Events attended", value: attended.length, href: "/dashboard/history" },
          { label: "Certificates", value: certs, href: "/dashboard/certificates" },
        ]} />
      </div>

      <Section title="Upcoming events" actions={<Link className="link" href="/dashboard/events">See all</Link>}>
        <RegistrationList rows={upcoming.slice(0, 5)} empty={<EmptyState title="No upcoming events" action={<Link href="/events" className={buttonClass("secondary")}>Find an event</Link>}>Events you register for will appear here.</EmptyState>} />
      </Section>

      <div className="grid gap-x-8 lg:grid-cols-2">
        <Section title="Notifications" actions={<Link className="link" href="/dashboard/notifications">See all</Link>}>
          <NotificationList items={notices} />
        </Section>
        <Section title="Your profile" actions={<Link className="link" href="/dashboard/profile">Edit</Link>}>
          <dl className="card divide-y divide-line px-5">
            {([
              ["Email", user.email],
              ["Phone", profile?.phone ?? "Not added"],
              ["City", profile?.city ?? "Not added"],
              ["Volunteer application", application ? <StatusBadge key="s" status={application.status} /> : "Not submitted"],
              ["Hours recorded", formatQuantity(attended.reduce((t, r) => t + (r.attendance?.hours ?? 0), 0))],
            ] as [string, React.ReactNode][]).map(([term, value]) => (
              <div key={term} className="flex justify-between gap-4 py-3"><dt className="text-muted">{term}</dt><dd className="min-w-0 break-words text-right font-medium">{value}</dd></div>
            ))}
          </dl>
        </Section>
      </div>
    </>
  );
}
