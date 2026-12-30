import { eq } from "drizzle-orm";
import { authRoute, notFound, parseBody, parseId } from "@/lib/api";
import { db } from "@/db";
import { certificates } from "@/db/schema";
import { audit, notify } from "@/lib/audit";
import { updateCertificateSchema } from "@/lib/validators";

export const PATCH = authRoute<{ id: string }>(["super_admin"], async ({ req, params, user }) => {
  const id = parseId(params.id, "Certificate");
  const { status } = await parseBody(req, updateCertificateSchema);
  return db.transaction(async (tx) => {
    const [certificate] = await tx
      .update(certificates)
      .set({ status, ...(status === "approved" ? { approvedById: user.id, approvedAt: new Date() } : {}) })
      .where(eq(certificates.id, id))
      .returning();
    if (!certificate) throw notFound("Certificate");
    if (status === "approved") {
      await notify(
        certificate.userId,
        {
          title: "Certificate ready",
          body: `Your certificate for ${certificate.eventTitle} is ready to download.`,
          link: "/dashboard/certificates",
        },
        tx,
      );
    }
    await audit(user.id, status === "approved" ? "approve" : "revoke", "certificate", id, { number: certificate.number }, tx);
    return { certificate, message: status === "approved" ? "Certificate approved." : "Certificate revoked." };
  });
});
