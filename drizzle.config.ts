import "dotenv/config";
import { defineConfig } from "drizzle-kit";
import { connectionOptions, databaseUrl } from "./src/db/url";

// Generating a migration needs no database, so a missing address is fine here.
const { connectionString = "", ssl } = databaseUrl({ optional: true }) ? connectionOptions({ direct: true }) : {};
const url = connectionString ? new URL(connectionString) : null;

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: url && ssl
    ? {
        host: url.hostname,
        port: Number(url.port || 5432),
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database: url.pathname.slice(1),
        ssl,
      }
    : { url: connectionString },
  strict: true,
});
