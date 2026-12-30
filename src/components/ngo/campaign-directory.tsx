import { CalendarSearch, Search, SearchX } from "lucide-react";
import Link from "next/link";
import { CAMPAIGN_ICONS } from "@/components/site/icons";
import { OpportunityRow, fromCampaign } from "@/components/site/opportunity";
import { PageIntro } from "@/components/site/page-intro";
import { EmptyState, FilterTabs, buttonClass } from "@/components/ui";
import { CAMPAIGNS, CAMPAIGN_KINDS, campaignOptions, type CampaignKind } from "@/lib/campaigns";
import { campaignCities, listPublicProgrammes } from "@/lib/ngo";

export type CampaignQuery = Partial<Record<"kind" | "city" | "q" | "when", string | string[]>>;
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 100) || undefined;

/** The public directory. `fixed` keeps the older single-category addresses working. */
export async function CampaignDirectory({ query, fixed, title = "Find a cause that matters to you", action = "/campaigns", children }: {
  query: CampaignQuery; fixed?: CampaignKind; title?: string; action?: string; children: React.ReactNode;
}) {
  const kind = fixed ?? CAMPAIGN_KINDS.find((k) => k === one(query.kind));
  const city = one(query.city), q = one(query.q);
  const when = one(query.when) === "past" ? "past" : "open";
  const [rows, cities] = await Promise.all([listPublicProgrammes({ kind, city, q, when }), campaignCities()]);
  const filtered = Boolean((!fixed && kind) || city || q);
  const past = when === "past";
  return (
    <>
      <PageIntro title={title}>{children}</PageIntro>
      <div className="wrap grid gap-x-10 gap-y-8 pb-24 lg:grid-cols-[18rem_1fr] lg:items-start">
        <form action={action} role="search" aria-label="Find a campaign" className="card grid gap-4 p-5 sm:max-lg:grid-cols-2 lg:sticky lg:top-28">
          <h2 className="text-lg sm:max-lg:col-span-2">Refine your search</h2>
          {past && <input type="hidden" name="when" value="past" />}
          <label className="text-sm font-semibold">Keyword<input type="search" name="q" defaultValue={q} maxLength={100} placeholder="Campaign, NGO or venue" className="control mt-1 font-normal" /></label>
          {!fixed && (
            <label className="text-sm font-semibold">Cause
              <select name="kind" defaultValue={kind ?? ""} className="control mt-1 font-normal"><option value="">Any cause</option>{campaignOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
          )}
          <label className="text-sm font-semibold">City
            <select name="city" defaultValue={city ?? ""} className="control mt-1 font-normal"><option value="">Any city</option>{cities.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <button className={buttonClass("primary", "md", "self-end")}><Search className="size-5" aria-hidden="true" /> Show results</button>
        </form>

        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <FilterTabs label="Campaign dates" name="when" value={past ? "past" : ""} all="Current and upcoming" options={[["past", "Past"]]} path={action} params={{ kind: fixed ? undefined : kind, city, q }} />
            <p className="text-muted" role="status">{rows.length === 1 ? "1 campaign" : `${rows.length} campaigns`}{filtered && <Link href={action} className="link ml-4">Clear filters</Link>}</p>
          </div>
          {kind && !fixed && <p className="mb-5 text-muted">{CAMPAIGNS[kind].intro}</p>}
          {rows.length > 0 ? <ul className="space-y-4">{rows.map((row) => <li key={row.programme.id}><OpportunityRow item={fromCampaign(row)} as="h2" /></li>)}</ul> : filtered ? (
            <EmptyState icon={SearchX} title="No campaigns match your search" action={<Link href={action} className={buttonClass("secondary")}>Clear filters</Link>}>Try a different cause or city, or check past campaigns.</EmptyState>
          ) : (
            <EmptyState icon={CalendarSearch} title={past ? "No past campaigns yet" : "No open campaigns at the moment"} action={<Link href="/events" className={buttonClass("primary")}>Browse EcoCare events</Link>}>
              {past ? "Completed campaigns will be listed here with their photos and updates." : "New campaigns are listed here as soon as our NGO partners publish them. EcoCare events are open to everyone."}
            </EmptyState>
          )}

          {!fixed && !filtered && !past && rows.length < 4 && (
            <section className="mt-12">
              <h2 className="text-xl">Browse by cause</h2>
              <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
                {campaignOptions.filter((o) => o.value !== "other").map((o) => {
                  const Icon = CAMPAIGN_ICONS[o.value];
                  return <li key={o.value} className="border-b border-line"><Link href={`${action}?kind=${o.value}`} className="flex min-h-14 items-center gap-3 font-semibold hover:text-brand"><Icon className="size-5 shrink-0 text-brand" aria-hidden="true" />{o.label}</Link></li>;
                })}
              </ul>
            </section>
          )}
          <p className="mt-10 text-muted">Organising a campaign? <Link href="/contact" className="link">Apply to become a partner</Link>.</p>
        </div>
      </div>
    </>
  );
}
