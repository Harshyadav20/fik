import { eq } from "drizzle-orm";
import { authRoute, parsePatch } from "@/lib/api";
import { db } from "@/db";
import { profiles, users } from "@/db/schema";
import { updateMeSchema } from "@/lib/validators";

const load = async (userId: string) => {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { id: true, name: true, email: true, role: true, createdAt: true },
    with: { profile: { columns: { userId: false, createdAt: false, updatedAt: false } } },
  });
  return { user };
};

export const GET = authRoute("any", ({ user }) => load(user.id));

export const PATCH = authRoute("any", async ({ req, user }) => {
  const { name, ...profile } = await parsePatch(req, updateMeSchema);
  await db.transaction(async (tx) => {
    if (name) await tx.update(users).set({ name }).where(eq(users.id, user.id));
    if (Object.keys(profile).length) {
      await tx
        .insert(profiles)
        .values({ ...profile, userId: user.id })
        .onConflictDoUpdate({ target: profiles.userId, set: { ...profile, updatedAt: new Date() } });
    }
  });
  return { ...(await load(user.id)), message: "Profile saved." };
});
