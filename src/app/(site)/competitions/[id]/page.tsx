import { CampaignDetail, campaignMetadata } from "@/components/ngo/campaign-detail";

type Props = { params: Promise<{ id: string }> };
export const generateMetadata = async ({ params }: Props) => campaignMetadata((await params).id, "competition");

export default async function CampaignPage({ params }: Props) {
  return <CampaignDetail id={(await params).id} kind="competition" />;
}
