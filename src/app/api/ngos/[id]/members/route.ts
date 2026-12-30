import { NextResponse } from "next/server";
import { db } from "@/db";
import { authRoute, parseBody, parseId } from "@/lib/api";
import { membershipSchema, requireManagedNgo } from "@/lib/ngo";
import { grantNgoAccess, revokeNgoAccess } from "@/lib/ngo-access";

export const POST = authRoute<{ id: string }>(["super_admin"], async ({ req, params, user }) => {
  const id = parseId(params.id, "NGO");
  const { email, isActive } = await parseBody(req, membershipSchema);
  return db.transaction(async (tx) => {
    const ngo = await requireManagedNgo(user, id, tx);
    if (!isActive) return revokeNgoAccess(tx, user.id, ngo, email);
    const result = await grantNgoAccess(tx, req, user.id, ngo, email);
    return NextResponse.json(result, { status: result.link ? 201 : 200, headers: { "Cache-Control": "no-store" } });
  });
});
