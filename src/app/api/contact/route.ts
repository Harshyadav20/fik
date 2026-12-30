import { parseBody, publicRoute } from "@/lib/api";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { notifyAdmins } from "@/lib/audit";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { contactSchema } from "@/lib/validators";

export const POST = publicRoute(async ({ req }) => {
  await rateLimit(`contact:${clientIp(req)}`, 5, 3600);
  const { website, ...message } = await parseBody(req, contactSchema);
  if (!website) {
    await db.insert(contactMessages).values(message);
    await notifyAdmins({ title: "New message", body: `${message.name}: ${message.subject}`, link: "/admin/messages" });
  }
  return Response.json({ message: "Thank you. Your message has reached us." }, { status: 201 });
});
