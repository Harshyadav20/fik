import { eq } from "drizzle-orm";
import { z } from "zod";
import { authRoute, notFound, parseBody, parseId } from "@/lib/api";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";

export const PATCH = authRoute<{ id: string }>(["super_admin"], async ({ req, params }) => {
  const { handled } = await parseBody(req, z.object({ handled: z.boolean() }));
  const [row] = await db
    .update(contactMessages)
    .set({ handledAt: handled ? new Date() : null })
    .where(eq(contactMessages.id, parseId(params.id, "Message")))
    .returning({ id: contactMessages.id });
  if (!row) throw notFound("Message");
  return { message: handled ? "Marked as handled." : "Reopened." };
});
