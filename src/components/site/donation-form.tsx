import { ApiForm } from "@/components/forms/api-form";
import { Field, Select, TextArea } from "@/components/forms/fields";
import { toOptions } from "@/lib/options";
import { CLOTHING_CATEGORIES, PLASTIC_CATEGORIES } from "@/lib/constants";
import type { SessionUser } from "@/lib/session";

export function DonationForm({ type, centres, user }: {
  type: "clothes" | "plastic"; centres: { id: string; name: string; city: string }[]; user: SessionUser | null;
}) {
  const clothes = type === "clothes";
  return (
    <div className="card p-5 sm:p-7">
      <ApiForm action="/api/donations" submitLabel="Register donation" extra={{ type }} finish>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name" name="donorName" autoComplete="name" required defaultValue={user?.name} />
          <Field label="Phone" name="donorPhone" type="tel" autoComplete="tel" required />
          <Field label="Email" name="donorEmail" type="email" autoComplete="email" defaultValue={user?.email} />
          <Field label={clothes ? "Number of pieces" : "Weight in kg"} name="quantity" type="number" required min={clothes ? 1 : 0.1} step={clothes ? 1 : 0.1} hint="An estimate is fine." />
          <Select label={clothes ? "Type of clothing" : "Type of plastic"} name="category" options={toOptions(clothes ? CLOTHING_CATEGORIES : PLASTIC_CATEGORIES)} defaultValue="Mixed" required />
          {centres.length > 0 && (
            <Select label="Collection centre" name="centreId" placeholder="Not decided yet" options={centres.map((c) => ({ value: c.id, label: `${c.name}, ${c.city}` }))} />
          )}
        </div>
        <TextArea label="Anything we should know" name="note" rows={3} maxLength={500} />
      </ApiForm>
    </div>
  );
}
