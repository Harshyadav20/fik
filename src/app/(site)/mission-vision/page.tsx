import type { Metadata } from "next";
import { Check } from "lucide-react";
import Link from "next/link";
import { PageIntro } from "@/components/site/page-intro";
import { Photo } from "@/components/site/photo";
import { Paragraphs, buttonClass } from "@/components/ui";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Mission and vision" };

const GOALS = [
  ["People", "/images/v3/clothing-drive.jpg", ["Encourage regular, voluntary blood donation", "Get good clothing to people who can use it", "Teach practical water-saving skills"]],
  ["Environment", "/images/v3/tree-plantation.jpg", ["Keep plastic out of drains, rivers and the sea", "Send more material for recycling", "Plant trees and follow up on their survival"]],
] as const;

export default async function MissionPage() {
  const settings = await getSettings();
  return (
    <>
      <PageIntro title="What we do, and what we are working towards">Our mission guides the work we take on today. Our vision is the change we want it to add up to.</PageIntro>
      <div className="wrap grid gap-5 pb-16 lg:grid-cols-2">
        <section className="on-dark rounded-2xl bg-ink p-7 text-white sm:p-10"><h2 className="text-base font-semibold text-marigold">Our mission</h2><Paragraphs text={settings.mission} className="mt-3 text-2xl font-semibold leading-snug tracking-tight sm:text-[1.75rem]" /></section>
        <section className="rounded-2xl bg-tint p-7 sm:p-10"><h2 className="text-base font-semibold text-brand">Our vision</h2><Paragraphs text={settings.vision} className="mt-3 text-2xl font-semibold leading-snug tracking-tight sm:text-[1.75rem]" /></section>
      </div>
      <section className="border-y border-line bg-white">
        <div className="wrap py-16 sm:py-20">
          <h2 className="heading">Our priorities</h2>
          <div className="mt-8 grid gap-x-10 gap-y-12 md:grid-cols-2">
            {GOALS.map(([title, image, goals]) => (
              <div key={title}>
                <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-tint"><Photo src={image} alt="" sizes="(min-width: 768px) 38rem, 100vw" className="object-cover" /></div>
                <h3 className="mt-5 text-xl">{title}</h3>
                <ul className="mt-2 divide-y divide-line">{goals.map((g) => <li key={g} className="flex gap-3 py-3"><Check className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />{g}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="wrap flex flex-wrap items-center justify-between gap-6 py-14">
        <h2 className="heading">Help us get there</h2>
        <div className="flex flex-wrap gap-3"><Link href="/volunteer" className={buttonClass("primary", "lg")}>Become a volunteer</Link><Link href="/impact" className={buttonClass("secondary", "lg")}>See our impact</Link></div>
      </section>
    </>
  );
}
