import type { Metadata } from "next";
import { CampaignDirectory, type CampaignQuery } from "@/components/ngo/campaign-directory";

export const metadata: Metadata = { title: "Competitions" };

export default async function Page({ searchParams }: { searchParams: Promise<CampaignQuery> }) {
  return <CampaignDirectory query={await searchParams} fixed="competition" title="Put your skills to good use" action="/competitions">Enter contests and challenges hosted by our NGO partners. Each listing explains who can take part and how to enter.</CampaignDirectory>;
}
