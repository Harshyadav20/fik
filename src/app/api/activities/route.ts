import { asc, eq } from "drizzle-orm";
import { authRoute, parseBody, publicRoute } from "@/lib/api";
import { db } from "@/db";
import { activities } from "@/db/schema";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/slug";
import { activitySchema } from "@/lib/validators";

export const GET = publicRoute(async ({ user }) => ({
  activities: await db
    .select()
    .from(activities)
    .where(user?.role === "super_admin" ? undefined : eq(activities.isPublished, true))
    .orderBy(asc(activities.sortOrder), asc(activities.title)),
}));

export const POST = authRoute(["super_admin"], async ({ req, user }) => {
  const input = await parseBody(req, activitySchema);
  const [activity] = await db.insert(activities).values({ ...input, slug: slugify(input.title) }).returning();
  await audit(user.id, "create", "activity", activity.id, { title: activity.title });
  return Response.json({ activity, message: "Initiative created." }, { status: 201 });
});
