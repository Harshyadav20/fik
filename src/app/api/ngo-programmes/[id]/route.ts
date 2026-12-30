import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ngoProgrammes } from "@/db/schema";
import { ApiError, authRoute, parseId, parsePatch } from "@/lib/api";
import { getManagedProgramme, updateProgrammeSchema } from "@/lib/ngo";
import { audit } from "@/lib/audit";

export const PATCH = authRoute<{id: string}>("any", async ({req, params, user}) => {
  const id = parseId(params.id, "Programme");
  const input = await parsePatch(req, updateProgrammeSchema);
  return db.transaction(async (tx) => {
    const previous = await getManagedProgramme(user, id, tx);
    const startsAt = input.startsAt ?? previous.startsAt;
    const endsAt = input.endsAt ?? previous.endsAt;
    if (endsAt <= startsAt) throw new ApiError(422, "End time must be after the start time.", { endsAt: "Choose a later time." });
    if (input.status === "completed" && endsAt > new Date()) throw new ApiError(422, "A campaign cannot be completed before it ends.");
    if (previous.status === "draft" && input.status && input.status !== "draft" && input.status !== "published") throw new ApiError(409, "Publish the draft first.");
    if (previous.status !== "draft" && input.kind && input.kind !== previous.kind) throw new ApiError(409, "Published campaign type cannot change.");
    // Keep published cancellations visible so people don't travel to a cancelled event.
    if (previous.status !== "draft" && input.status === "draft") throw new ApiError(409, "Published campaigns can be cancelled, not returned to drafts.");
    if (previous.status === "cancelled" && input.status && input.status !== "cancelled") throw new ApiError(409, "Cancelled campaigns cannot be reopened.");
    const [programme] = await tx.update(ngoProgrammes).set(input).where(eq(ngoProgrammes.id, id)).returning();
    await audit(user.id, "update", "ngo_programme", id, { ...input }, tx);
    return { programme, message: "Campaign saved." };
  });
});
