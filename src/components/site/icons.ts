import { CloudRain, Droplet, GraduationCap, HeartPulse, Megaphone, PackageOpen, Recycle, Shapes, Shirt, Sprout, Trophy, Waves, type LucideIcon } from "lucide-react";
import type { CampaignKind } from "@/lib/campaigns";
import type { Kind } from "@/lib/constants";

/** One icon per subject, used the same way for EcoCare initiatives and NGO campaigns. */
export const KIND_ICONS: Record<Kind, LucideIcon> = {
  blood_donation: Droplet, beach_cleanup: Waves, plastic_collection: Recycle, clothes_recycling: Shirt,
  tree_distribution: Sprout, water_harvesting: CloudRain, other: Shapes,
};
export const CAMPAIGN_ICONS: Record<CampaignKind, LucideIcon> = {
  blood_donation: Droplet, community_cleanup: Waves, plastic_recycling: Recycle, clothing_food_aid: Shirt, plantation: Sprout,
  water_harvesting: CloudRain, education_training: GraduationCap, health_wellness: HeartPulse, awareness: Megaphone,
  competition: Trophy, donation_drive: PackageOpen, other: Shapes,
};

const V3 = "/images/v3";
/** Illustrative photo for a campaign whose organiser has not posted one yet. */
export const CAMPAIGN_IMAGES: Record<CampaignKind, string> = {
  blood_donation: `${V3}/blood-donation.jpg`, community_cleanup: `${V3}/coastal-cleanup.jpg`, plastic_recycling: `${V3}/plastic-recycling.jpg`,
  clothing_food_aid: `${V3}/clothing-drive.jpg`, plantation: `${V3}/tree-plantation.jpg`, water_harvesting: `${V3}/rainwater-harvesting.jpg`,
  education_training: `${V3}/rainwater-harvesting.jpg`, health_wellness: `${V3}/blood-donation.jpg`, awareness: `${V3}/volunteers-portrait.jpg`,
  competition: `${V3}/hero-community.jpg`, donation_drive: `${V3}/clothing-drive.jpg`, other: `${V3}/ngo-partners.jpg`,
};
