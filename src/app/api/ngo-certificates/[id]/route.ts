import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ngoCertificates } from "@/db/schema";
import { authRoute, notFound, parseBody, parseId } from "@/lib/api";
import { certificateReviewSchema } from "@/lib/ngo";
import { audit, notify } from "@/lib/audit";

export const PATCH = authRoute<{id:string}>(["super_admin"], async ({req,params,user}) => {
  const id = parseId(params.id,"Certificate");
  const {status} = await parseBody(req,certificateReviewSchema);
  return db.transaction(async tx => {
    const [previous] = await tx.select().from(ngoCertificates).where(eq(ngoCertificates.id,id)).limit(1);
    if (!previous) throw notFound("Certificate");
    const [certificate] = await tx.update(ngoCertificates).set({
      status, approvedById: status === "approved" ? user.id : previous.approvedById,
      approvedAt: status === "approved" ? new Date() : previous.approvedAt
    }).where(eq(ngoCertificates.id,id)).returning();
    await audit(user.id,status,"ngo_certificate",id,{},tx);
    await notify(certificate.userId,{
      title: status === "approved" ? "NGO certificate ready" : "NGO certificate revoked",
      body: certificate.eventTitle,
      link: "/dashboard/ngo-certificates"
    },tx);
    return {message: status === "approved" ? "Certificate approved." : "Certificate revoked."};
  });
});
