import { NextResponse } from "next/server";
import { db } from "@/db";
import { ngos } from "@/db/schema";
import { authRoute, parseBody, publicRoute } from "@/lib/api";
import { createNgoSchema, publicNgoPredicate } from "@/lib/ngo";
import { grantNgoAccess } from "@/lib/ngo-access";
import { uniqueSlug } from "@/lib/slug";
import { audit } from "@/lib/audit";
import { asc } from "drizzle-orm";

export const GET = publicRoute(async () => ({ ngos: await db.select({ id: ngos.id, name: ngos.name, slug: ngos.slug, summary: ngos.summary, website: ngos.website, city: ngos.city }).from(ngos).where(publicNgoPredicate).orderBy(asc(ngos.name)).limit(100) }));

/** Creates the organisation and, if an address is given, its first manager in the same step. */
export const POST = authRoute(["super_admin"], async ({ req, user }) => {
  const { managerEmail, status, ...input } = await parseBody(req, createNgoSchema);
  return db.transaction(async (tx) => {
    const approval = status === "active" ? { approvedById: user.id, approvedAt: new Date() } : {};
    const [ngo] = await tx.insert(ngos).values({ ...input, status, ...approval, slug: uniqueSlug(input.name) }).returning();
    await audit(user.id, "create", "ngo", ngo.id, { status }, tx);
    const access = managerEmail ? await grantNgoAccess(tx, req, user.id, ngo, managerEmail) : null;
    const saved = status === "active" ? `${ngo.name} is approved and listed.` : `${ngo.name} is saved and waiting for approval.`;
    return NextResponse.json({ ngo, link: access?.link, message: [saved, access?.message].filter(Boolean).join(" ") }, { status: 201, headers: { "Cache-Control": "no-store" } });
  });
});
