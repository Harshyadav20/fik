import type { Metadata } from "next";
import { CampaignDirectory, type CampaignQuery } from "@/components/ngo/campaign-directory";

export const metadata: Metadata = { title: "Donation drives" };

export default async function Page({ searchParams }: { searchParams: Promise<CampaignQuery> }) {
  return <CampaignDirectory query={await searchParams} fixed="donation_drive" title="Give what is needed, where it is needed" action="/donation-drives">Find drives collecting goods for our NGO partners. Check what each one accepts before you travel.</CampaignDirectory>;
}
