import { z } from "zod";
import { authRoute, parseQuery } from "@/lib/api";
import { certificatePdf } from "@/lib/pdf";

export const GET = authRoute(["super_admin"], async ({ req }) => {
  const { variant } = parseQuery(req, z.object({ variant: z.enum(["event", "ngo"]).default("event") }));
  const pdf = await certificatePdf({
    number:"SAMPLE",
    recipientName:"Example Participant",
    eventTitle:variant==="ngo"?"Example Partner NGO Campaign":"Example Community Service Event",
    eventDate:new Date("2027-01-03T06:00:00Z"),
    approvedAt:null,
  }, { variant, sample:true });
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type":"application/pdf",
      "Content-Disposition":`inline; filename="ecocare-${variant}-certificate-sample.pdf"`,
      "Cache-Control":"private, no-store",
      "X-Content-Type-Options":"nosniff",
    },
  });
});
