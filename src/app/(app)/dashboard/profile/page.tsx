import { eq } from "drizzle-orm";
import { ApiForm } from "@/components/forms/api-form";
import { Field, PasswordField, Select, TextArea } from "@/components/forms/fields";
import { toOptions } from "@/lib/options";
import { PageHeader } from "@/components/ui";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { requirePageUser } from "@/lib/auth";
import { BLOOD_GROUPS } from "@/lib/constants";

export const metadata = { title: "Profile and settings" };

export default async function ProfilePage() {
  const user = await requirePageUser();
  const profile = await db.query.profiles.findFirst({ where: eq(profiles.userId, user.id) });
  return (
    <>
      <PageHeader title="Profile and settings" description={`Signed in as ${user.email}`} />
      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <section className="card p-5 sm:p-7">
          <h2 className="mb-4 text-lg">Your details</h2>
          <ApiForm action="/api/users/me" method="PATCH" submitLabel="Save profile">
            <Field label="Full name" name="name" required minLength={2} maxLength={100} defaultValue={user.name} hint="This name is printed on new certificates." />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone" name="phone" type="tel" autoComplete="tel" defaultValue={profile?.phone ?? ""} />
              <Field label="City" name="city" maxLength={80} defaultValue={profile?.city ?? ""} />
              <Select label="Blood group" name="bloodGroup" placeholder="Not given" options={toOptions(BLOOD_GROUPS)} defaultValue={profile?.bloodGroup ?? ""} />
              <Field label="Emergency contact" name="emergencyContact" maxLength={120} placeholder="Name and phone" defaultValue={profile?.emergencyContact ?? ""} />
            </div>
            <TextArea label="Address" name="address" rows={2} maxLength={300} defaultValue={profile?.address ?? ""} />
            <Field label="Skills" name="skills" maxLength={300} defaultValue={profile?.skills ?? ""} />
          </ApiForm>
        </section>
        <section className="card p-5 sm:p-7">
          <h2 className="mb-4 text-lg">Change password</h2>
          <ApiForm action="/api/users/me/password" submitLabel="Change password" reset>
            <PasswordField label="Current password" name="currentPassword" autoComplete="current-password" required />
            <PasswordField label="New password" name="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters, with a letter and a number." />
          </ApiForm>
        </section>
      </div>
    </>
  );
}
