import Link from "next/link";
import { RegistrationList, getMyRegistrations } from "@/components/app/my-registrations";
import { EmptyState, PageHeader, Section, buttonClass } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";

export const metadata = { title: "My events" };

export default async function MyEventsPage() {
  const user = await requirePageUser();
  const upcoming = (await getMyRegistrations(user.id)).filter((r) => r.isUpcoming);
  const group = (status: string) => upcoming.filter((r) => r.status === status);
  const declined = group("rejected");
  return (
    <>
      <PageHeader title="My events" description="Track your registrations for upcoming events." actions={<Link href="/events" className={buttonClass("primary")}>Browse events</Link>} />
      <Section title="Confirmed">
        <RegistrationList rows={group("approved")} empty={<EmptyState title="No confirmed places yet">Events move here once a coordinator confirms your place.</EmptyState>} />
      </Section>
      <Section title="Awaiting confirmation">
        <RegistrationList rows={group("pending")} empty={<EmptyState title="Nothing awaiting confirmation" action={<Link href="/events" className={buttonClass("secondary")}>Find an event</Link>}>New registrations are listed here first.</EmptyState>} />
      </Section>
      {declined.length > 0 && <Section title="Declined"><RegistrationList rows={declined} empty={null} /></Section>}
    </>
  );
}
