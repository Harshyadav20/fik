import { eq } from "drizzle-orm";
import { authRoute, notFound, parseId } from "@/lib/api";
import { db } from "@/db";
import { certificates } from "@/db/schema";
import { certificatePdf } from "@/lib/pdf";

export const GET = authRoute<{ id: string }>("any", async ({ params, user }) => {
  const [certificate] = await db.select().from(certificates).where(eq(certificates.id, parseId(params.id, "Certificate")));
  const allowed = certificate && (user.role === "super_admin" || certificate.userId === user.id);
  if (!allowed || certificate.status !== "approved") throw notFound("Certificate");
  const pdf = await certificatePdf(certificate);
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${certificate.number}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
});
