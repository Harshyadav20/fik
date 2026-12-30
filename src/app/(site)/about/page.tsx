import type { Metadata } from "next";
import { ClipboardCheck, MapPin, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { PageIntro } from "@/components/site/page-intro";
import { Paragraphs, buttonClass } from "@/components/ui";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "About us" };

const PRINCIPLES = [
  [MapPin, "Start locally", "We focus on work that volunteers can reach, understand and return to."],
  [ClipboardCheck, "Record what happens", "Waste is weighed, saplings are counted and attendance is marked. Only recorded results are published."],
  [ShieldCheck, "Leave clinical work to professionals", "Licensed medical partners carry out every blood donation. Volunteers help with everything around it."],
  [Users, "Keep it open", "Joining is free, and no previous volunteering experience is needed."],
] as const;

export default async function AboutPage() {
  const settings = await getSettings();
  return (
    <>
      <PageIntro title="We help communities turn concern into action" image="/images/about.jpg" alt="Volunteers planting saplings on a hillside" actions={<><Link href="/activities" className={buttonClass("primary", "lg")}>See our initiatives</Link><Link href="/mission-vision" className={buttonClass("secondary", "lg")}>Mission and vision</Link></>}>
        EcoCare Mission makes it easier to take part in social service and environmental work close to where you live.
      </PageIntro>
      <section className="border-y border-line bg-white">
        <div className="wrap grid gap-x-16 gap-y-6 py-16 sm:py-20 lg:grid-cols-[1fr_1.6fr]">
          <h2 className="heading">Who we are</h2>
          <Paragraphs text={settings.aboutText} className="max-w-2xl text-lg text-ink-soft" />
        </div>
      </section>
      <section className="wrap py-16 sm:py-20">
        <h2 className="heading">How we work</h2>
        <ul className="mt-8 grid gap-x-14 gap-y-9 sm:grid-cols-2">
          {PRINCIPLES.map(([Icon, title, text]) => (
            <li key={title} className="flex gap-5"><span className="grid size-12 shrink-0 place-items-center rounded-lg bg-tint text-brand"><Icon className="size-6" aria-hidden="true" /></span><div><h3 className="text-lg">{title}</h3><p className="mt-1 text-muted">{text}</p></div></li>
          ))}
        </ul>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-tint p-6 sm:p-9">
          <div><h2 className="text-2xl">There is a place for you here</h2><p className="mt-1 text-muted">Volunteer your time, donate goods or bring your organisation on board.</p></div>
          <div className="flex flex-wrap gap-3"><Link href="/volunteer" className={buttonClass("primary")}>Join as a volunteer</Link><Link href="/contact" className={buttonClass("secondary")}>Contact us</Link></div>
        </div>
      </section>
    </>
  );
}
