import { eq } from "drizzle-orm";
import { authRoute, notFound, parseId, parsePatch } from "@/lib/api";
import { db } from "@/db";
import { collectionCentres } from "@/db/schema";
import { audit } from "@/lib/audit";
import { centreSchema } from "@/lib/validators";

export const PATCH = authRoute<{ id: string }>(["super_admin"], async ({ req, params, user }) => {
  const id = parseId(params.id, "Centre");
  const patch = await parsePatch(req, centreSchema);
  const [centre] = await db.update(collectionCentres).set(patch).where(eq(collectionCentres.id, id)).returning();
  if (!centre) throw notFound("Centre");
  await audit(user.id, "update", "collection_centre", id, { fields: Object.keys(patch) });
  return { centre, message: "Centre saved." };
});
