import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { ngoMemberships, ngos } from "@/db/schema";
import { authRoute, notFound, parseId, parsePatch } from "@/lib/api";
import { audit, notify } from "@/lib/audit";
import { ngoSchema } from "@/lib/ngo";

export const PATCH = authRoute<{ id: string }>(["super_admin"], async ({ req, params, user }) => {
  const id = parseId(params.id, "NGO");
  const input = await parsePatch(req, ngoSchema.extend({ status: z.enum(["active", "inactive"]) }));
  return db.transaction(async (tx) => {
    const [before] = await tx.select().from(ngos).where(eq(ngos.id, id)).for("update");
    if (!before) throw notFound("NGO");
    const approving = before.status === "pending" && input.status === "active";
    const [ngo] = await tx.update(ngos).set({ ...input, ...(approving ? { approvedById: user.id, approvedAt: new Date() } : {}) }).where(eq(ngos.id, id)).returning();
    await audit(user.id, approving ? "approve" : "update", "ngo", id, { ...input }, tx);
    if (approving) {
      const managers = await tx.select({ id: ngoMemberships.userId }).from(ngoMemberships).where(and(eq(ngoMemberships.ngoId, id), eq(ngoMemberships.isActive, true)));
      await notify(managers.map((m) => m.id), { title: `${ngo.name} is approved`, body: "You can now add campaigns.", link: `/ngo/${id}` }, tx);
    }
    return { ngo, message: approving ? "NGO approved." : "NGO updated." };
  });
});
