import { authRoute, parseBody, parseId } from "@/lib/api";
import { audit } from "@/lib/audit";
import { changeRegistration } from "@/lib/events";
import { updateRegistrationSchema } from "@/lib/validators";

const MESSAGES = {
  approved: "Registration approved.",
  rejected: "Registration declined.",
  cancelled: "Your registration was cancelled.",
};

export const PATCH = authRoute<{ id: string }>("any", async ({ req, params, user }) => {
  const id = parseId(params.id, "Registration");
  const { status } = await parseBody(req, updateRegistrationSchema);
  const registration = await changeRegistration(user, id, status);
  if (status !== "cancelled") await audit(user.id, status, "registration", id, { eventId: registration.eventId });
  return { registration, message: MESSAGES[status] };
});
