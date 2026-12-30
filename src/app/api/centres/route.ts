import { asc, eq } from "drizzle-orm";
import { authRoute, parseBody, publicRoute } from "@/lib/api";
import { db } from "@/db";
import { collectionCentres } from "@/db/schema";
import { audit } from "@/lib/audit";
import { centreSchema } from "@/lib/validators";

export const GET = publicRoute(async () => ({
  centres: await db
    .select()
    .from(collectionCentres)
    .where(eq(collectionCentres.isActive, true))
    .orderBy(asc(collectionCentres.name)),
}));

export const POST = authRoute(["super_admin"], async ({ req, user }) => {
  const [centre] = await db.insert(collectionCentres).values(await parseBody(req, centreSchema)).returning();
  await audit(user.id, "create", "collection_centre", centre.id, { name: centre.name });
  return Response.json({ centre, message: "Centre added." }, { status: 201 });
});
