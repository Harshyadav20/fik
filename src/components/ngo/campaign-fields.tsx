"use client";

import { useState } from "react";
import { Select, TextArea } from "@/components/forms/fields";
import { CAMPAIGNS, campaignOptions, type CampaignKind } from "@/lib/campaigns";

/** The category decides which guidance visitors need, so the last question changes with it. */
export function CampaignFields({ kind: initial, accepts, children }: { kind?: CampaignKind; accepts?: string | null; children: React.ReactNode }) {
  const [kind, setKind] = useState<CampaignKind | undefined>(initial);
  const category = CAMPAIGNS[kind ?? "other"];
  return (
    <>
      <Select label="Category" name="kind" required placeholder={initial ? undefined : "Choose a category"} options={campaignOptions} defaultValue={initial ?? ""} onChange={(e) => setKind((e.target.value || undefined) as CampaignKind | undefined)} />
      {children}
      <TextArea label={category.guidance} name="accepts" rows={3} hint={`${category.hint} Up to 300 characters.`} maxLength={300} defaultValue={accepts ?? ""} />
    </>
  );
}
