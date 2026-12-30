/**
 * Creates the first super admin, or promotes an existing account.
 *
 *   npm run admin:create                  asks for the details
 *   ADMIN_NAME=… ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run admin:create
 */
import { eq } from "drizzle-orm";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { auditLogs, profiles, users } from "../src/db/schema";
import { hashPassword } from "../src/lib/password";
import { registerSchema } from "../src/lib/validators";
import { withDatabase } from "./connect";

const details = registerSchema.pick({ name: true, email: true, password: true });

async function readDetails() {
  const { ADMIN_NAME: name, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (name && email && password) return { name, email, password };
  const rl = createInterface({ input: stdin, output: stdout });
  const answers = {
    name: name ?? (await rl.question("Name: ")),
    email: email ?? (await rl.question("Email: ")),
    password: password ?? (await rl.question("Password (at least 8 characters, with a letter and a number): ")),
  };
  rl.close();
  return answers;
}

withDatabase(async (db) => {
  const result = details.safeParse(await readDetails());
  if (!result.success) throw new Error(result.error.issues.map((i) => i.message).join("\n"));
  const { name, email, password } = result.data;

  const [existing] = await db.select().from(users).where(eq(users.email, email));
  if (existing) {
    await db.update(users).set({ role: "super_admin", isActive: true }).where(eq(users.id, existing.id));
    await db.insert(auditLogs).values({ action: "promote_admin", entity: "user", entityId: existing.id, details: { via: "cli" } });
    console.log(`${email} already had an account and is now a super admin. Their password was not changed.`);
    return;
  }
  const [admin] = await db
    .insert(users)
    .values({ name, email, passwordHash: await hashPassword(password), role: "super_admin" })
    .returning({ id: users.id });
  await db.insert(profiles).values({ userId: admin.id });
  await db.insert(auditLogs).values({ action: "create_admin", entity: "user", entityId: admin.id, details: { via: "cli" } });
  console.log(`Super admin created for ${email}.`);
});
