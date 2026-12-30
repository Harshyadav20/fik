import { eq } from "drizzle-orm";
import { authRoute, ApiError, notFound, parseId, parsePatch } from "@/lib/api";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { audit, notify } from "@/lib/audit";
import { ROLE_LABELS } from "@/lib/constants";
import { updateUserSchema } from "@/lib/validators";

export const PATCH = authRoute<{ id: string }>(["super_admin"], async ({ req, params, user }) => {
  const id = parseId(params.id, "User");
  // Blocking changes to your own account also guarantees that one active admin always remains.
  if (id === user.id) throw new ApiError(409, "You cannot change your own role or status. Ask another admin.");
  const patch = await parsePatch(req, updateUserSchema);

  return db.transaction(async (tx) => {
    const [before] = await tx.select().from(users).where(eq(users.id, id)).for("update");
    if (!before) throw notFound("User");
    const [after] = await tx
      .update(users)
      .set(patch)
      .where(eq(users.id, id))
      .returning({ id: users.id, name: users.name, role: users.role, isActive: users.isActive });
    if (patch.isActive === false) await tx.delete(sessions).where(eq(sessions.userId, id));
    if (patch.role && patch.role !== before.role) {
      await notify(id, { title: "Your role changed", body: `You are now a ${ROLE_LABELS[patch.role].toLowerCase()}.` }, tx);
    }
    await audit(
      user.id,
      "update",
      "user",
      id,
      { email: before.email, from: { role: before.role, isActive: before.isActive }, to: patch },
      tx,
    );
    return { user: after, message: "User updated." };
  });
});
