import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { ApiError, authRoute, parseBody, parseQuery, publicRoute } from "@/lib/api";
import { db } from "@/db";
import { gallery } from "@/db/schema";
import { audit } from "@/lib/audit";
import { getManagedEvent } from "@/lib/events";
import { rateLimit } from "@/lib/rate-limit";
import type { SessionUser } from "@/lib/session";
import { removeImage, storeImage } from "@/lib/storage";
import { galleryMetaSchema, videoSchema } from "@/lib/validators";
import { videoEmbedUrl } from "@/lib/video";

const query = z.object({ activityId: z.uuid().optional(), type: z.enum(["photo", "video"]).optional() });

export const GET = publicRoute(async ({ req }) => {
  const { activityId, type } = parseQuery(req, query);
  return {
    items: await db
      .select({
        id: gallery.id,
        type: gallery.type,
        url: gallery.url,
        caption: gallery.caption,
        activityId: gallery.activityId,
        eventId: gallery.eventId,
        createdAt: gallery.createdAt,
      })
      .from(gallery)
      .where(
        and(
          eq(gallery.isPublished, true),
          activityId ? eq(gallery.activityId, activityId) : undefined,
          type ? eq(gallery.type, type) : undefined,
        ),
      )
      .orderBy(desc(gallery.createdAt))
      .limit(200),
  };
});

/** Coordinators attach media to their own events; the activity is taken from the event. */
async function resolveLinks(user: SessionUser, meta: z.output<typeof galleryMetaSchema>) {
  if (meta.eventId) {
    const event = await getManagedEvent(user, meta.eventId);
    return { eventId: event.id, activityId: event.activityId };
  }
  if (user.role === "coordinator") {
    throw new ApiError(422, "Please check the highlighted fields.", { eventId: "Choose one of your events." });
  }
  return { eventId: null, activityId: meta.activityId };
}

/** Multipart form data uploads a photo; JSON adds a YouTube or Vimeo video. */
export const POST = authRoute(["coordinator", "super_admin"], async ({ req, user }) => {
  await rateLimit(`upload:${user.id}`, 100, 3600);
  let values: typeof gallery.$inferInsert;

  if (req.headers.get("content-type")?.includes("multipart/form-data")) {
    const form = await req.formData();
    const meta = galleryMetaSchema.parse({
      caption: form.get("caption") ?? undefined,
      activityId: form.get("activityId"),
      eventId: form.get("eventId"),
    });
    const links = await resolveLinks(user, meta);
    const stored = await storeImage(form.get("file"));
    values = { type: "photo", url: stored.url, storageKey: stored.key, caption: meta.caption, ...links };
  } else {
    const input = await parseBody(req, videoSchema);
    if (!videoEmbedUrl(input.url)) {
      throw new ApiError(422, "Please check the highlighted fields.", { url: "Use a YouTube or Vimeo link." });
    }
    values = { type: "video", url: input.url, caption: input.caption, ...(await resolveLinks(user, input)) };
  }

  try {
    const [item] = await db.insert(gallery).values({ ...values, uploadedById: user.id }).returning();
    await audit(user.id, "create", "gallery", item.id, { caption: item.caption, type: item.type });
    return Response.json({ item, message: "Added to the gallery." }, { status: 201 });
  } catch (err) {
    await removeImage(values.storageKey ?? null);
    throw err;
  }
});
