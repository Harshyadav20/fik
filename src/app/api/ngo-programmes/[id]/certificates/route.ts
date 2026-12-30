import { randomUUID } from "node:crypto";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { ngoCertificates, users } from "@/db/schema";
import { ApiError, authRoute, notFound, parseBody, parseId } from "@/lib/api";
import { certificateRequestSchema, getManagedProgramme } from "@/lib/ngo";
import { audit, notifyAdmins } from "@/lib/audit";
import { canPrintName } from "@/lib/pdf";
import { rateLimit } from "@/lib/rate-limit";

export const POST = authRoute<{id:string}>("any", async ({ req, params, user }) => {
  const id = parseId(params.id, "Programme");
  const {email} = await parseBody(req, certificateRequestSchema);
  await getManagedProgramme(user, id);
  await rateLimit(`ngo-cert:${user.id}`, 100, 3600);
  return db.transaction(async tx => {
    const programme = await getManagedProgramme(user, id, tx);
    if (programme.status !== "completed" || programme.endsAt > new Date()) throw new ApiError(409, "Complete the campaign before requesting certificates.");
    const [recipient] = await tx.select({id: users.id, name: users.name}).from(users).where(and(eq(users.email,email),eq(users.isActive,true))).limit(1);
    if (!recipient) throw notFound("Registered recipient");
    if (!(await canPrintName(recipient.name))) throw new ApiError(422, "The recipient must use a printable Latin-script name for the PDF certificate.");
    const [certificate] = await tx.insert(ngoCertificates).values({
      programmeId:id, userId:recipient.id, recipientName:recipient.name, eventTitle:programme.title, eventDate:programme.startsAt,
      number: "NGO-" + randomUUID().toUpperCase(), requestedById:user.id
    }).returning();
    await audit(user.id,"request","ngo_certificate",certificate.id,{programmeId:id},tx);
    await notifyAdmins({title:"NGO certificate request",body:"An NGO manager confirmed a participant and requested a certificate.",link:"/admin/ngo-certificates"},tx);
    return Response.json({certificate,message:"Request sent to EcoCare for approval."},{status:201});
  });
});
