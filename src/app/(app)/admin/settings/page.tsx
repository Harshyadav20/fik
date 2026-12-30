import { ApiForm } from "@/components/forms/api-form";
import { Field, TextArea } from "@/components/forms/fields";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { emailConfigured } from "@/lib/email";
import { storageConfigured } from "@/lib/storage";

export const metadata = { title: "Website settings" };

export default async function SettingsPage() {
  await requireAdmin();
  const s = await getSettings();
  const missing = [
    !emailConfigured() && "Password reset emails are off. Set RESEND_API_KEY and EMAIL_FROM. Until then, create password links under Users.",
    !storageConfigured() && "Photo uploads are off. Set SUPABASE_URL and SUPABASE_SECRET_KEY.",
  ].filter(Boolean) as string[];
  return (
    <>
      <PageHeader title="Website settings" description="Edit the text and contact details shown on the public website." />
      {missing.length > 0 && <ul className="mb-6 space-y-1 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-900">{missing.map((m) => <li key={m}>{m}</li>)}</ul>}
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <section className="card p-5 sm:p-7">
          <h2 className="mb-4 text-lg">Page content</h2>
          <ApiForm action="/api/settings" method="PATCH" submitLabel="Save content">
            <Field label="Announcement bar" name="announcement" maxLength={200} defaultValue={s.announcement} hint="Shown above the menu on every page. Leave blank to hide it." />
            <Field label="Home page heading" name="heroHeading" required maxLength={120} defaultValue={s.heroHeading} />
            <TextArea label="Home page introduction" name="heroText" rows={3} maxLength={400} defaultValue={s.heroText} />
            <TextArea label="About us" name="aboutText" rows={9} maxLength={3000} defaultValue={s.aboutText} />
            <TextArea label="Mission" name="mission" rows={3} maxLength={1000} defaultValue={s.mission} />
            <TextArea label="Vision" name="vision" rows={3} maxLength={1000} defaultValue={s.vision} />
          </ApiForm>
        </section>
        <section className="card p-5 sm:p-7">
          <h2 className="mb-1 text-lg">Contact details</h2>
          <p className="mb-4 text-sm text-muted">Anything left blank is not shown on the website.</p>
          <ApiForm action="/api/settings" method="PATCH" submitLabel="Save contact details">
            <Field label="Email" name="contactEmail" type="email" defaultValue={s.contactEmail} />
            <Field label="Phone" name="contactPhone" type="tel" defaultValue={s.contactPhone} />
            <TextArea label="Address" name="contactAddress" rows={3} maxLength={400} defaultValue={s.contactAddress} />
            <Field label="Map link" name="mapUrl" type="url" placeholder="https://" defaultValue={s.mapUrl} />
            <Field label="Facebook" name="facebookUrl" type="url" placeholder="https://" defaultValue={s.facebookUrl} />
            <Field label="Instagram" name="instagramUrl" type="url" placeholder="https://" defaultValue={s.instagramUrl} />
            <Field label="YouTube" name="youtubeUrl" type="url" placeholder="https://" defaultValue={s.youtubeUrl} />
          </ApiForm>
        </section>
      </div>
    </>
  );
}
