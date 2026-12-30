import { eq } from "drizzle-orm";
import { authRoute, forbidden, notFound, parseId, parsePatch } from "@/lib/api";
import { db } from "@/db";
import { gallery } from "@/db/schema";
import { audit } from "@/lib/audit";
import { getManagedEvent } from "@/lib/events";
import type { SessionUser } from "@/lib/session";
import { removeImage } from "@/lib/storage";
import { updateGallerySchema } from "@/lib/validators";

async function getManagedItem(user: SessionUser, id: string) {
  const [item] = await db.select().from(gallery).where(eq(gallery.id, id));
  if (!item) throw notFound("Gallery item");
  if (user.role !== "super_admin") {
    if (!item.eventId) throw forbidden();
    await getManagedEvent(user, item.eventId);
  }
  return item;
}

export const PATCH = authRoute<{ id: string }>(["coordinator", "super_admin"], async ({ req, params, user }) => {
  const id = parseId(params.id, "Gallery item");
  await getManagedItem(user, id);
  const patch = await parsePatch(req, updateGallerySchema);
  const [item] = await db.update(gallery).set(patch).where(eq(gallery.id, id)).returning();
  await audit(user.id, "update", "gallery", id, patch);
  return { item, message: "Gallery item saved." };
});

export const DELETE = authRoute<{ id: string }>(["coordinator", "super_admin"], async ({ params, user }) => {
  const id = parseId(params.id, "Gallery item");
  const item = await getManagedItem(user, id);
  await db.delete(gallery).where(eq(gallery.id, id));
  await removeImage(item.storageKey);
  await audit(user.id, "delete", "gallery", id, { caption: item.caption });
  return { message: "Removed from the gallery." };
});
