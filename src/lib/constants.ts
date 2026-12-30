/** Values shared by the server and the browser. Nothing secret belongs here. */
import type { Metric, Role } from "@/db/schema";

export const SITE_NAME = "EcoCare Mission";
export const SITE_SUBTITLE = "Social Service and Environmental Sustainability";
export const TAGLINE = "Together for Humanity, Together for Nature.";
export const TIME_ZONE = process.env.NEXT_PUBLIC_TIMEZONE || "Asia/Kolkata";
export const PAGE_SIZE = 20;

export const ROLE_LABELS: Record<Role, string> = {
  volunteer: "Volunteer",
  coordinator: "Coordinator",
  super_admin: "Super admin",
};

export const ROLE_HOME: Record<Role, string> = {
  volunteer: "/dashboard",
  coordinator: "/coordinator",
  super_admin: "/admin",
};

export const KINDS = [
  "blood_donation",
  "beach_cleanup",
  "plastic_collection",
  "clothes_recycling",
  "tree_distribution",
  "water_harvesting",
  "other",
] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_LABELS: Record<Kind, string> = {
  blood_donation: "Blood donation",
  beach_cleanup: "Coastal clean-ups",
  plastic_collection: "Plastic recycling",
  clothes_recycling: "Clothing drives",
  tree_distribution: "Tree plantation",
  water_harvesting: "Rainwater harvesting",
  other: "Other",
};

export const METRICS: Record<Metric, { label: string; unit: string }> = {
  waste_collected_kg: { label: "Coastal waste cleared", unit: "kg" },
  plastic_collected_kg: { label: "Plastic collected", unit: "kg" },
  plastic_recycled_kg: { label: "Plastic sent for recycling", unit: "kg" },
  clothes_collected: { label: "Clothes collected", unit: "pieces" },
  clothes_distributed: { label: "Clothes passed on for reuse", unit: "pieces" },
  clothes_recycled: { label: "Fabric sent for recycling", unit: "pieces" },
  trees_distributed: { label: "Saplings handed out", unit: "saplings" },
  trees_planted: { label: "Saplings planted", unit: "saplings" },
  trees_surviving: { label: "Saplings surviving at follow-up", unit: "saplings" },
};
export const METRIC_KEYS = Object.keys(METRICS) as Metric[];

/** Metrics worth recording for each kind of activity, most relevant first. */
export const KIND_METRICS: Record<Kind, Metric[]> = {
  blood_donation: [],
  beach_cleanup: ["waste_collected_kg", "plastic_collected_kg"],
  plastic_collection: ["plastic_collected_kg", "plastic_recycled_kg"],
  clothes_recycling: ["clothes_collected", "clothes_distributed", "clothes_recycled"],
  tree_distribution: ["trees_distributed", "trees_planted", "trees_surviving"],
  water_harvesting: [],
  other: METRIC_KEYS,
};

export const CLOTHING_CATEGORIES = [
  "Men's wear",
  "Women's wear",
  "Children's wear",
  "Winter wear",
  "Household linen",
  "Mixed",
] as const;

export const PLASTIC_CATEGORIES = [
  "PET bottles",
  "Hard plastic (HDPE / PP)",
  "Film and packets (LDPE)",
  "Multilayer packaging",
  "Mixed",
] as const;

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

export const AVAILABILITY = ["Weekends", "Weekdays", "Both weekdays and weekends", "Only for specific events"] as const;

export const DONATION_LABELS = { clothes: "Clothes", plastic: "Plastic", money: "Money", other: "Other" } as const;
export const DONATION_UNITS = { clothes: "pieces", plastic: "kg", money: "₹", other: "units" } as const;

export function formatQuantity(value: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 }).format(value);
}

export function formatDonation(type: keyof typeof DONATION_UNITS, quantity: number) {
  return type === "money" ? `₹${formatQuantity(quantity)}` : `${formatQuantity(quantity)} ${DONATION_UNITS[type]}`;
}
