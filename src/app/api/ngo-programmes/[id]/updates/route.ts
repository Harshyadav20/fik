import { db } from "@/db";
import { ngoProgrammeUpdates } from "@/db/schema";
import { ApiError, authRoute, parseBody, parseId } from "@/lib/api";
import { getManagedProgramme, programmeUpdateSchema } from "@/lib/ngo";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { removeImage, storeImage } from "@/lib/storage";

export const POST = authRoute<{id:string}>("any", async ({req, params, user}) => {
  const id = parseId(params.id, "Programme");
  let programme = await getManagedProgramme(user, id);
  if (programme.status === "draft" || programme.status === "cancelled") throw new ApiError(409, "Publish an active campaign before posting a live update.");
  await rateLimit(`ngo-update:${user.id}`, 40, 3600);
  let photo: Awaited<ReturnType<typeof storeImage>> | undefined;
  let text: string;
  if (req.headers.get("content-type")?.includes("multipart/form-data")) {
    const data = await req.formData();
    text = programmeUpdateSchema.parse({ text: data.get("text"), consent: data.get("consent") === "on" }).text;
    const file = data.get("file");
    if (file instanceof File && file.size > 0) {
      if (data.get("consent") !== "on") throw new ApiError(422, "Confirm that you may publish this image.", { consent: "Photo permission required." });
      photo = await storeImage(file);
    }
  } else {
    text = (await parseBody(req, programmeUpdateSchema)).text;
  }
  try {
    return await db.transaction(async (tx) => {
      programme = await getManagedProgramme(user, id, tx);
      if (programme.status === "draft" || programme.status === "cancelled") throw new ApiError(409, "Campaign is no longer active.");
      const [update] = await tx.insert(ngoProgrammeUpdates).values({ programmeId: id, text, photoUrl: photo?.url, storageKey: photo?.key, createdById: user.id }).returning();
      await audit(user.id, "create", "ngo_programme_update", update.id, { programmeId: id }, tx);
      return Response.json({ update, message: "Update published." }, { status: 201 });
    });
  } catch (error) {
    if (photo) await removeImage(photo.key);
    throw error;
  }
});
