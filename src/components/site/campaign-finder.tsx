import { Search } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/components/ui";
import { campaignOptions } from "@/lib/campaigns";

/** The search at the heart of the home page. A plain form, so it works before any script loads. */
export function CampaignFinder({ cities }: { cities: string[] }) {
  return (
    <form action="/campaigns" role="search" aria-label="Find a campaign" className="rounded-2xl border border-line bg-white p-5 shadow-lift sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-xl">Find a campaign near you</h2>
        <Link href="/events" className="link text-[.9375rem]">Or see EcoCare events</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1.3fr_auto] lg:items-end">
        <label className="text-sm font-semibold">Cause
          <select name="kind" className="control mt-1 font-normal"><option value="">Any cause</option>{campaignOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
        <label className="text-sm font-semibold">City
          <select name="city" className="control mt-1 font-normal"><option value="">Any city</option>{cities.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="text-sm font-semibold">Keyword
          <input type="search" name="q" maxLength={100} placeholder="Campaign, NGO or venue" className="control mt-1 font-normal" />
        </label>
        <button className={buttonClass("primary", "md", "self-end")}><Search className="size-5" aria-hidden="true" /> Search campaigns</button>
      </div>
    </form>
  );
}
