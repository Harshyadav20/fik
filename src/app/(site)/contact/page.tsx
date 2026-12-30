import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ApiForm } from "@/components/forms/api-form";
import { Field, TextArea } from "@/components/forms/fields";
import { PageIntro } from "@/components/site/page-intro";
import { getCurrentUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact us" };

export default async function ContactPage() {
  const [settings, user] = await Promise.all([getSettings(), getCurrentUser()]);
  const details = [
    settings.contactEmail && ["Email", <a key="e" className="link" href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>],
    settings.contactPhone && ["Phone", <a key="p" className="link" href={`tel:${settings.contactPhone.replace(/[^+\d]/g, "")}`}>{settings.contactPhone}</a>],
    settings.contactAddress && ["Address", <span key="a" className="whitespace-pre-line">{settings.contactAddress}</span>],
    settings.mapUrl && ["Directions", <a key="m" className="link" href={settings.mapUrl} target="_blank" rel="noopener noreferrer">Open map</a>],
  ].filter(Boolean) as [string, React.ReactNode][];
  return (
    <>
      <PageIntro title="How can we help?">Ask about volunteering, donations, an upcoming event or a partnership with your organisation.</PageIntro>
      <div className="wrap grid gap-x-14 gap-y-10 pb-24 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <div className="card relative p-5 sm:p-8">
          <ApiForm action="/api/contact" submitLabel="Send message" finish>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Your name" name="name" autoComplete="name" required defaultValue={user?.name} />
              <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={user?.email} />
            </div>
            <Field label="Subject" name="subject" required minLength={3} maxLength={150} />
            <TextArea label="Message" name="message" rows={6} required minLength={10} maxLength={3000} />
            <div aria-hidden="true" className="absolute -left-[9999px]"><label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          </ApiForm>
        </div>
        <aside className="space-y-8">
          {details.length > 0 && <dl className="divide-y divide-line">{details.map(([term, value]) => <div key={term} className="py-3.5"><dt className="text-sm text-muted">{term}</dt><dd className="font-semibold">{value}</dd></div>)}</dl>}
          <div className="rounded-2xl bg-tint p-6">
            <h2 className="text-lg">Applying as an NGO?</h2>
            <p className="mt-2 text-muted">Include your organisation&apos;s registered name, city, website and the kind of campaigns you run. This helps us review your request.</p>
          </div>
          <div>
            <h2 className="text-lg">You may find it faster here</h2>
            <ul className="mt-2 divide-y divide-line">{[["/events", "Find or register for an event"], ["/activities/old-clothes-recycling", "Donate clothes"], ["/activities/plastic-collection", "Donate plastic for recycling"], ["/volunteer", "Apply to volunteer"]].map(([href, label]) => <li key={href}><Link href={href} className="flex min-h-12 items-center justify-between gap-3 font-semibold hover:text-brand">{label}<ArrowRight className="size-4 text-brand" aria-hidden="true" /></Link></li>)}</ul>
          </div>
        </aside>
      </div>
    </>
  );
}
