import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { authRoute, ApiError, parseBody, parseQuery } from "@/lib/api";
import { db } from "@/db";
import { profiles, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { PAGE_SIZE } from "@/lib/constants";
import { newToken } from "@/lib/crypto";
import { hashPassword } from "@/lib/password";
import { createResetLink } from "@/lib/password-reset";
import { createUserSchema } from "@/lib/validators";

const query = z.object({
  q: z.string().max(100).optional(),
  role: z.enum(["volunteer", "coordinator", "super_admin"]).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export const GET = authRoute(["super_admin"], async ({ req }) => {
  const { q, role, page } = parseQuery(req, query);
  const where = and(
    role ? eq(users.role, role) : undefined,
    q ? or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`)) : undefined,
  );
  const [rows, [total]] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(where)
      .orderBy(desc(users.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(users).where(where),
  ]);
  return { users: rows, total: total.n, page };
});

/** Creates an account with an unusable password and returns a one-time link for its owner to set one. */
export const POST = authRoute(["super_admin"], async ({ req, user }) => {
  const input = await parseBody(req, createUserSchema);
  const passwordHash = await hashPassword(newToken());
  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(users)
      .values({ name: input.name, email: input.email, role: input.role, passwordHash })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    if (!row) throw new ApiError(409, "An account with this email already exists.", { email: "Already registered." });
    await tx.insert(profiles).values({ userId: row.id, phone: input.phone });
    await audit(user.id, "create", "user", row.id, { email: input.email, role: input.role }, tx);
    return row;
  });
  const link = await createResetLink(req, created.id, 72);
  return Response.json(
    { id: created.id, link, message: "Account created. Send this link to them; it works once and expires in 3 days." },
    { status: 201 },
  );
});
