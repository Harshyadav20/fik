import { eq } from "drizzle-orm";
import { authRoute, notFound, parseId, parsePatch } from "@/lib/api";
import { db } from "@/db";
import { donations } from "@/db/schema";
import { audit, notify } from "@/lib/audit";
import { formatDonation } from "@/lib/constants";
import { syncDonationImpact } from "@/lib/donations";
import { updateDonationSchema } from "@/lib/validators";

export const PATCH = authRoute<{ id: string }>(["super_admin"], async ({ req, params, user }) => {
  const id = parseId(params.id, "Donation");
  const patch = await parsePatch(req, updateDonationSchema);
  return db.transaction(async (tx) => {
    const [before] = await tx.select().from(donations).where(eq(donations.id, id)).for("update");
    if (!before) throw notFound("Donation");
    const received = (patch.status ?? before.status) === "received";
    const [donation] = await tx
      .update(donations)
      .set({ ...patch, receivedAt: received ? (before.receivedAt ?? new Date()) : null })
      .where(eq(donations.id, id))
      .returning();
    await syncDonationImpact(donation, user.id, tx);
    if (donation.userId && received && before.status !== "received") {
      await notify(
        donation.userId,
        { title: "Donation received", body: `Thank you. We received your donation of ${formatDonation(donation.type, donation.quantity)}.` },
        tx,
      );
    }
    await audit(user.id, "update", "donation", id, { from: before.status, to: patch }, tx);
    return { donation, message: "Donation updated." };
  });
});
