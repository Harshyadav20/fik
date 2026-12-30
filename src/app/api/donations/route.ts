import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { authRoute, ApiError, parseBody, parseQuery, publicRoute } from "@/lib/api";
import { db } from "@/db";
import { collectionCentres, donations } from "@/db/schema";
import { audit, notifyAdmins } from "@/lib/audit";
import { syncDonationImpact } from "@/lib/donations";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { adminDonationSchema, pledgeSchema } from "@/lib/validators";

const query = z.object({
  type: z.enum(["clothes", "plastic", "money", "other"]).optional(),
  status: z.enum(["pledged", "received", "cancelled"]).optional(),
});

/** Admins see every donation; everyone else sees their own. */
export const GET = authRoute("any", async ({ req, user }) => {
  const { type, status } = parseQuery(req, query);
  const rows = await db.query.donations.findMany({
    where: and(
      user.role === "super_admin" ? undefined : eq(donations.userId, user.id),
      type ? eq(donations.type, type) : undefined,
      status ? eq(donations.status, status) : undefined,
    ),
    with: { centre: { columns: { name: true } } },
    orderBy: desc(donations.createdAt),
    limit: 200,
  });
  return { donations: rows };
});

/** Anyone can register clothes or plastic. Only admins can record money or mark something as received. */
export const POST = publicRoute(async ({ req, user }) => {
  const isAdmin = user?.role === "super_admin";
  if (!isAdmin) await rateLimit(`donation:${clientIp(req)}`, 10, 3600);
  const input = isAdmin
    ? await parseBody(req, adminDonationSchema)
    : { ...(await parseBody(req, pledgeSchema)), status: "pledged" as const };

  if (input.centreId) {
    const [centre] = await db.select().from(collectionCentres).where(eq(collectionCentres.id, input.centreId));
    const accepts = input.type === "clothes" ? centre?.acceptsClothes : input.type === "plastic" ? centre?.acceptsPlastic : true;
    if (!centre?.isActive || !accepts) {
      throw new ApiError(422, "Please check the highlighted fields.", { centreId: "This centre does not accept that." });
    }
  }

  const donation = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(donations)
      .values({
        ...input,
        userId: isAdmin ? null : user?.id,
        receivedAt: input.status === "received" ? new Date() : null,
      })
      .returning();
    await syncDonationImpact(row, user?.id ?? null, tx);
    if (isAdmin) await audit(user.id, "create", "donation", row.id, { type: row.type, quantity: row.quantity }, tx);
    else {
      await notifyAdmins(
        { title: "New donation registered", body: `${row.donorName} registered a ${row.type} donation.`, link: "/admin/donations" },
        tx,
      );
    }
    return row;
  });
  return Response.json(
    {
      donation: { id: donation.id, type: donation.type, quantity: donation.quantity, status: donation.status },
      message: isAdmin ? "Donation recorded." : "Thank you. Your donation is registered and we will contact you about drop-off.",
    },
    { status: 201 },
  );
});
