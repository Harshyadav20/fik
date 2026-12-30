import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { Award, CalendarCheck, GraduationCap } from "lucide-react";
import Link from "next/link";
import { PageIntro, SplitPhoto } from "@/components/site/page-intro";
import { VolunteerForm } from "@/components/site/volunteer-form";
import { EmptyState, StatusBadge, buttonClass } from "@/components/ui";
import { db } from "@/db";
import { volunteerApplications } from "@/db/schema";
import { getPublishedActivities } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Join as a volunteer" };

export default async function VolunteerPage() {
  const user = await getCurrentUser();
  const [activities, application] = await Promise.all([
    getPublishedActivities(),
    user ? db.query.volunteerApplications.findFirst({ where: eq(volunteerApplications.userId, user.id) }) : undefined,
  ]);
  return (
    <>
      <PageIntro title="Your time. Their future.">Join EcoCare Mission as a volunteer. Choose the causes you care about, tell us when you are free and register for events that fit your schedule.</PageIntro>
      <div className="wrap grid gap-x-14 gap-y-12 pb-24 lg:grid-cols-[1.45fr_1fr] lg:items-start">
        <div>
          {application && application.status !== "rejected" ? (
            <EmptyState
              title={application.status === "approved" ? "You are an approved volunteer" : "Your application is under review"}
              action={<Link href={application.status === "approved" ? "/events" : "/dashboard"} className={buttonClass("primary")}>{application.status === "approved" ? "Browse events" : "Go to your dashboard"}</Link>}
            >
              {application.status === "approved" ? "You are ready to go. Choose an event and register for a volunteer role." : "You will be notified in your dashboard when a decision is made. You can register for events in the meantime."}
            </EmptyState>
          ) : (
            <>
              {application && <p className="mb-6 flex flex-wrap items-center gap-2">Your last application: <StatusBadge status="rejected" /> You can update your answers and apply again.</p>}
              <VolunteerForm signedIn={!!user} activities={activities.map((a) => ({ value: a.id, label: a.title }))} defaults={application ? { interests: application.interests, availability: application.availability, motivation: application.motivation } : undefined} />
            </>
          )}
        </div>
        <aside>
          <div className="hidden lg:block"><SplitPhoto src="/images/v3/volunteers-portrait.jpg" alt="Two volunteers carrying a crate of saplings" crop="50% 28%" /></div>
          <h2 className="mb-2 text-xl lg:mt-8">What to expect</h2>
          <ul className="divide-y divide-line">
            {([
              [GraduationCap, "No experience needed", "Coordinators explain your role and the safety steps before each event."],
              [CalendarCheck, "A schedule that suits you", "Commit to one event at a time. You can cancel before it starts."],
              [Award, "A record of your work", "Hours, attendance and certificates are saved to your account."],
            ] as const).map(([Icon, title, text]) => <li key={title} className="flex gap-4 py-4"><Icon className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden="true" /><div><h3 className="text-base">{title}</h3><p className="text-muted">{text}</p></div></li>)}
          </ul>
          {!user && <p className="mt-4 rounded-xl bg-tint p-4">Already have an account? <Link className="link" href="/login?next=/volunteer">Sign in to apply</Link></p>}
        </aside>
      </div>
    </>
  );
}
