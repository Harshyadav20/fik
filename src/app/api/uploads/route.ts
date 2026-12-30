import { authRoute } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { storeImage } from "@/lib/storage";

/** Cover images for events and activities. */
export const POST = authRoute(["coordinator", "super_admin"], async ({ req, user }) => {
  await rateLimit(`upload:${user.id}`, 100, 3600);
  const form = await req.formData();
  const { url } = await storeImage(form.get("file"));
  return Response.json({ url }, { status: 201 });
});
