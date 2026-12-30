"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiForm } from "@/components/forms/api-form";
import { CheckboxGroup, Select, TextArea } from "@/components/forms/fields";
import { toOptions, type Option } from "@/lib/options";
import { AccountFields } from "@/components/site/account-fields";
import { AVAILABILITY } from "@/lib/constants";

type Props = {
  signedIn: boolean;
  activities: Option[];
  defaults?: { interests: string[]; availability: string; motivation: string | null };
};

/** New visitors create an account first, then answer the volunteering questions on the same page. */
export function VolunteerForm({ signedIn, activities, defaults }: Props) {
  const router = useRouter();
  const [wantsAccount] = useState(!signedIn);
  return (
    <div className="card p-5 sm:p-8">
      {wantsAccount && (
        <p className="mb-5 text-sm font-medium text-muted" aria-live="polite">{signedIn ? "Step 2 of 2: volunteering" : "Step 1 of 2: your account"}</p>
      )}
      {!signedIn ? (
        <ApiForm key="account" action="/api/auth/register" submitLabel="Continue" startsSession>
          <AccountFields />
          <p className="text-sm text-muted">By continuing you agree to our <a className="link" href="/terms" target="_blank">terms</a> and <a className="link" href="/privacy" target="_blank">privacy policy</a>.</p>
        </ApiForm>
      ) : (
        <ApiForm key="application" action="/api/volunteer-applications" submitLabel="Send application" className="space-y-6"
          footer={wantsAccount && <button type="button" className="link" onClick={() => router.push("/dashboard")}>Do this later</button>}>
          <CheckboxGroup legend="Which causes interest you?" name="interests" options={activities} defaultValue={defaults?.interests} />
          <Select label="When are you available?" name="availability" placeholder="Choose one" options={toOptions(AVAILABILITY)} required defaultValue={defaults?.availability ?? ""} />
          <TextArea label="What would you like to contribute?" name="motivation" maxLength={1000} defaultValue={defaults?.motivation ?? ""} hint="Mention any useful skills, such as first aid, driving or photography." />
        </ApiForm>
      )}
    </div>
  );
}
