import { authRoute, parseBody, parseId } from "@/lib/api";
import { audit } from "@/lib/audit";
import { recordAttendance } from "@/lib/events";
import { attendanceSchema } from "@/lib/validators";

export const PUT = authRoute<{ id: string }>(["coordinator", "super_admin"], async ({ req, params, user }) => {
  const id = parseId(params.id, "Registration");
  const input = await parseBody(req, attendanceSchema);
  const record = await recordAttendance(user, id, input);
  await audit(user.id, "record_attendance", "registration", id, input);
  return { record, message: input.attended ? "Marked present." : "Marked absent." };
});
