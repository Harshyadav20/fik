import type { Metadata } from "next";
import { CampaignDirectory, type CampaignQuery } from "@/components/ngo/campaign-directory";

export const metadata: Metadata = { title: "Campaigns", description: "Search blood donation camps, clean-ups, donation drives and workshops run by approved NGOs." };

export default async function CampaignsPage({ searchParams }: { searchParams: Promise<CampaignQuery> }) {
  return <CampaignDirectory query={await searchParams}>Search campaigns run by approved NGOs. Filter by cause or city, then open one for its dates, address and what to bring.</CampaignDirectory>;
}
