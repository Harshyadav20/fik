import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { ngoProgrammeUpdates } from "@/db/schema";
import { authRoute, notFound, parseId } from "@/lib/api";
import { getManagedProgramme } from "@/lib/ngo";
import { audit } from "@/lib/audit";
import { removeImage } from "@/lib/storage";
export const DELETE = authRoute<{id:string;updateId:string}>("any", async ({params,user}) => {
  const id = parseId(params.id, "Programme"), updateId = parseId(params.updateId, "Update");
  const removed = await db.transaction(async tx => {
    await getManagedProgramme(user,id,tx);
    const [update] = await tx.delete(ngoProgrammeUpdates).where(and(eq(ngoProgrammeUpdates.id,updateId),eq(ngoProgrammeUpdates.programmeId,id))).returning();
    if (!update) throw notFound("Update");
    await audit(user.id,"delete","ngo_programme_update",updateId,{programmeId:id},tx);
    return update;
  });
  await removeImage(removed.storageKey);
  return {message:"Update removed."};
});
