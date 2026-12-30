import { authRoute, parsePatch } from "@/lib/api";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { audit } from "@/lib/audit";
import { getSettings } from "@/lib/settings";
import { settingsSchema } from "@/lib/validators";

export const GET = authRoute(["super_admin"], async () => ({ settings: await getSettings() }));

export const PATCH = authRoute(["super_admin"], async ({ req, user }) => {
  const patch = await parsePatch(req, settingsSchema);
  await db.transaction(async (tx) => {
    for (const [key, value] of Object.entries(patch) as [string, string][]) {
      await tx
        .insert(siteSettings)
        .values({ key, value, updatedById: user.id })
        .onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedById: user.id, updatedAt: new Date() } });
    }
    await audit(user.id, "update", "settings", null, { fields: Object.keys(patch) }, tx);
  });
  return { message: "Settings saved." };
});
