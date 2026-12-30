/**
 * Prepares a new database in one step, and can be run again safely.
 *
 *   npm run setup
 */
import { and, eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { users } from "../src/db/schema";
import { BUCKET, ensureBucket, supabaseStorage } from "../src/lib/supabase-storage";
import { addActivities } from "./add-activities";
import { withDatabase } from "./connect";

withDatabase(async (db) => {
  console.log("1. Database: connected.");
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("2. Tables: up to date.");
  console.log(`3. Activities: ${await addActivities(db)}`);

  if (supabaseStorage()) {
    try {
      console.log(`4. Photo storage: bucket "${BUCKET}" ${(await ensureBucket()) === "created" ? "created" : "is ready"}.`);
    } catch (err) {
      console.error(`4. Photo storage: ${err instanceof Error ? err.message : err}`);
      process.exitCode = 1;
    }
  } else {
    console.log("4. Photo storage: skipped, because SUPABASE_URL and SUPABASE_SECRET_KEY are not set.");
  }

  const admins = await db.$count(users, and(eq(users.role, "super_admin"), eq(users.isActive, true)));
  console.log(admins ? `5. Super admins: ${admins}. You can log in at /login.` : "5. Super admins: none yet. Run: npm run admin:create");
});
