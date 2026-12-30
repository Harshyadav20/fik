import "server-only";
import { eq } from "drizzle-orm";
import type { Executor } from "@/db";
import { donations, impactRecords } from "@/db/schema";

const METRIC = { clothes: "clothes_collected", plastic: "plastic_collected_kg" } as const;

/** Keeps the impact total in step with a donation: counted once while received, and not otherwise. */
export async function syncDonationImpact(
  donation: typeof donations.$inferSelect,
  recordedById: string | null,
  tx: Executor,
) {
  await tx.delete(impactRecords).where(eq(impactRecords.donationId, donation.id));
  if (donation.status !== "received" || !(donation.type in METRIC)) return;
  await tx.insert(impactRecords).values({
    metric: METRIC[donation.type as keyof typeof METRIC],
    quantity: donation.quantity,
    category: donation.category,
    centreId: donation.centreId,
    donationId: donation.id,
    recordedOn: donation.receivedAt ?? new Date(),
    recordedById,
  });
}
