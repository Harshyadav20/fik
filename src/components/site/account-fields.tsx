import { Field, PasswordField } from "@/components/forms/fields";

export function AccountFields() {
  return (
    <>
      <Field label="Full name" name="name" autoComplete="name" required minLength={2} maxLength={100} hint="Use the name you want on certificates." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Phone" name="phone" type="tel" autoComplete="tel" required />
      </div>
      <Field label="City" name="city" autoComplete="address-level2" maxLength={80} />
      <PasswordField label="Password" name="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters, with a letter and a number." />
    </>
  );
}
