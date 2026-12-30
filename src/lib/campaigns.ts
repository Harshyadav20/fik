/** Campaign categories, shared by the server and the browser. */
import type { ngoProgrammeKindEnum } from "@/db/schema";

export type CampaignKind = (typeof ngoProgrammeKindEnum.enumValues)[number];

type Category = {
  /** One campaign: "Blood donation". */
  label: string;
  /** What visitors see when they filter the directory. */
  intro: string;
  /** Heading for the guidance text on the public page, and the matching form label. */
  guidance: string;
  /** Tells the manager what is useful to write for this category. */
  hint: string;
};

export const CAMPAIGNS: Record<CampaignKind, Category> = {
  blood_donation: { label: "Blood donation", intro: "Donate at a camp run with a blood bank or hospital. Check eligibility before you travel.", guidance: "Who can donate and what to bring", hint: "Eligibility, ID needed, and the blood bank or hospital responsible." },
  community_cleanup: { label: "Community clean-up", intro: "Help clear litter from a beach, lake, park or street in your area.", guidance: "What to bring and wear", hint: "Footwear, water, gloves or bags, and the exact meeting point." },
  plastic_recycling: { label: "Plastic recycling", intro: "Drop off clean, sorted plastic and other recyclable materials.", guidance: "What is accepted", hint: "Types accepted, how to clean and sort them, and what you cannot take." },
  clothing_food_aid: { label: "Clothing and food aid", intro: "Contribute clothes, groceries or cooked meals, or help distribute them.", guidance: "What is needed", hint: "Items needed, their condition or shelf life, and what you cannot take." },
  plantation: { label: "Tree plantation", intro: "Join a planting day or collect a sapling to grow at home.", guidance: "Saplings and what to bring", hint: "Species, saplings per person, tools, and care after planting." },
  water_harvesting: { label: "Rainwater harvesting", intro: "Learn how rainwater systems work, or help install one.", guidance: "What you will learn or do", hint: "Topics or work planned, and who it suits." },
  education_training: { label: "Education and training", intro: "Support or attend classes, workshops and skills training.", guidance: "Who it is for and what to bring", hint: "Age group or level, language, materials, and any fee." },
  health_wellness: { label: "Health and wellness", intro: "Attend health check-ups, wellbeing sessions and advice camps.", guidance: "Who can attend and what to bring", hint: "Services offered, who provides them, and reports to bring. Do not ask for medical details here." },
  awareness: { label: "Awareness", intro: "Take part in talks, rallies and community information drives.", guidance: "What to expect", hint: "Topic, speakers or route, and how people can take part." },
  competition: { label: "Competition", intro: "Enter contests and challenges open to your age group.", guidance: "How to enter", hint: "Age groups, rules, materials, and how winners are chosen." },
  donation_drive: { label: "Donation drive", intro: "Give goods that partner organisations have asked for.", guidance: "What to bring", hint: "Items accepted, their condition, and what you cannot take." },
  other: { label: "Other", intro: "More ways to support community organisations.", guidance: "Good to know", hint: "Anything people should know before they come." },
};

/** Order used in filters and forms. */
export const CAMPAIGN_KINDS = Object.keys(CAMPAIGNS) as [CampaignKind, ...CampaignKind[]];
export const campaignOptions = CAMPAIGN_KINDS.map((value) => ({ value, label: CAMPAIGNS[value].label }));

export const campaignPath = (id: string) => `/campaigns/${id}`;

export type CampaignPhase = "upcoming" | "live" | "ended" | "completed" | "cancelled" | "draft";

/** What a visitor needs to know, worked out from the saved status and the dates. */
export function campaignPhase(c: { status: "draft" | "published" | "completed" | "cancelled"; startsAt: Date; endsAt: Date }, now = new Date()): CampaignPhase {
  if (c.status !== "published") return c.status;
  if (c.endsAt <= now) return "ended";
  return c.startsAt <= now ? "live" : "upcoming";
}
