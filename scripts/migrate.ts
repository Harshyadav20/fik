import { migrate } from "drizzle-orm/node-postgres/migrator";
import { withDatabase } from "./connect";

withDatabase(async (db) => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Database is up to date.");
});
