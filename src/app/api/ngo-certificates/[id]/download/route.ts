import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ngoCertificates } from "@/db/schema";
import { authRoute, notFound, parseId } from "@/lib/api";
import { certificatePdf } from "@/lib/pdf";

export const GET = authRoute<{id:string}>("any", async ({params,user}) => {
  const [certificate] = await db.select().from(ngoCertificates).where(eq(ngoCertificates.id,parseId(params.id,"Certificate"))).limit(1);
  if (!certificate || certificate.status !== "approved" || (user.role !== "super_admin" && certificate.userId !== user.id)) throw notFound("Certificate");
  const pdf = await certificatePdf(certificate, { variant: "ngo" });
  return new Response(Buffer.from(pdf), { headers:{
    "Content-Type":"application/pdf",
    "Content-Disposition":`attachment; filename="${certificate.number}.pdf"`,
    "Cache-Control":"private, no-store"
  }});
});
