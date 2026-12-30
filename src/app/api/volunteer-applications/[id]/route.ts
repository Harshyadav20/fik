import { eq } from "drizzle-orm";
import { authRoute, notFound, parseBody, parseId } from "@/lib/api";
import { db } from "@/db";
import { volunteerApplications } from "@/db/schema";
import { audit, notify } from "@/lib/audit";
import { reviewSchema } from "@/lib/validators";

export const PATCH = authRoute<{ id: string }>(["super_admin"], async ({ req, params, user }) => {
  const id = parseId(params.id, "Application");
  const { status } = await parseBody(req, reviewSchema);
  return db.transaction(async (tx) => {
    const [application] = await tx
      .update(volunteerApplications)
      .set({ status, reviewedById: user.id, reviewedAt: new Date() })
      .where(eq(volunteerApplications.id, id))
      .returning();
    if (!application) throw notFound("Application");
    await notify(
      application.userId,
      status === "approved"
        ? { title: "Welcome, volunteer", body: "Your volunteer application was approved. Browse events to get started.", link: "/events" }
        : { title: "Volunteer application update", body: "Your volunteer application was not accepted this time. You can update it and apply again.", link: "/volunteer" },
      tx,
    );
    await audit(user.id, status === "approved" ? "approve" : "reject", "volunteer_application", id, {}, tx);
    return { application, message: status === "approved" ? "Volunteer approved." : "Application declined." };
  });
});
