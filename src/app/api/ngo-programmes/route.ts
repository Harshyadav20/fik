import { NextResponse } from "next/server";
import { db } from "@/db";
import { ngoProgrammes } from "@/db/schema";
import { ApiError, authRoute, parseBody, parseQuery, publicRoute } from "@/lib/api";
import { CAMPAIGN_KINDS } from "@/lib/campaigns";
import { createProgrammeSchema, listPublicProgrammes, requireManagedNgo } from "@/lib/ngo";
import { audit } from "@/lib/audit";
import { z } from "zod";

export const GET = publicRoute(async ({ req }) => {
  const { kind, city } = parseQuery(req, z.object({ kind: z.enum(CAMPAIGN_KINDS).optional(), city: z.string().trim().min(1).max(100).optional() }));
  return { programmes: (await listPublicProgrammes({ kind, city })).map(({ programme, ngo }) => ({ id: programme.id, kind: programme.kind, title: programme.title, description: programme.description, venue: programme.venue, address: programme.address, city: programme.city, mapUrl: programme.mapUrl, accepts: programme.accepts, startsAt: programme.startsAt, endsAt: programme.endsAt, status: programme.status, ngo })) };
});

export const POST = authRoute("any", async ({req, user}) => {
  const input = await parseBody(req, createProgrammeSchema);
  if (input.endsAt <= input.startsAt) throw new ApiError(422, "End time must be after the start time.", { endsAt: "Choose a later time." });
  return db.transaction(async (tx) => {
    const ngo = await requireManagedNgo(user, input.ngoId, tx);
    if (ngo.status !== "active") throw new ApiError(409, "This NGO is inactive.");
    const [programme] = await tx.insert(ngoProgrammes).values({ ...input, createdById: user.id }).returning();
    await audit(user.id, "create", "ngo_programme", programme.id, { ngoId: ngo.id }, tx);
    return NextResponse.json({ programme, message: input.status === "draft" ? "Draft saved." : "Campaign published." }, { status: 201 });
  });
});
