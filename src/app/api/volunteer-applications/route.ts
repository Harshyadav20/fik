import { and, desc, eq, inArray } from "drizzle-orm";
import { authRoute, ApiError, parseBody } from "@/lib/api";
import { db } from "@/db";
import { activities, volunteerApplications } from "@/db/schema";
import { notifyAdmins } from "@/lib/audit";
import { applicationSchema } from "@/lib/validators";

export const GET = authRoute(["super_admin"], async () => ({
  applications: await db.query.volunteerApplications.findMany({
    with: { user: { columns: { id: true, name: true, email: true } } },
    orderBy: desc(volunteerApplications.createdAt),
    limit: 200,
  }),
}));

export const POST = authRoute("any", async ({ req, user }) => {
  const input = await parseBody(req, applicationSchema);
  const interests = [...new Set(input.interests)];
  const known = await db.select({ id: activities.id }).from(activities).where(inArray(activities.id, interests));
  if (known.length !== interests.length) {
    throw new ApiError(422, "Please check the highlighted fields.", { interests: "One of these activities is no longer available." });
  }

  const values = { interests, availability: input.availability, motivation: input.motivation ?? null };
  const [existing] = await db.select().from(volunteerApplications).where(eq(volunteerApplications.userId, user.id));
  if (existing?.status === "approved") throw new ApiError(409, "You are already an approved volunteer.");
  if (existing?.status === "pending") throw new ApiError(409, "Your application is already being reviewed.");

  // The unique constraint on user_id settles two submissions arriving together.
  const [application] = existing
    ? await db
        .update(volunteerApplications)
        .set({ ...values, status: "pending", reviewedAt: null, reviewedById: null })
        .where(and(eq(volunteerApplications.id, existing.id), eq(volunteerApplications.status, "rejected")))
        .returning()
    : await db.insert(volunteerApplications).values({ ...values, userId: user.id }).returning();
  await notifyAdmins({ title: "New volunteer application", body: `${user.name} applied to volunteer.`, link: "/admin/volunteers" });
  return Response.json(
    { application, message: "Application sent. We will notify you here once it has been reviewed." },
    { status: 201 },
  );
});
