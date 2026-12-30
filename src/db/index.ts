import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { connectionOptions } from "./url";

export type Database = NodePgDatabase<typeof schema>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
/** Either the database or an open transaction, for helpers that work in both. */
export type Executor = Database | Transaction;

const globalForDb = globalThis as unknown as { ecocareDb?: Database };

function connect(): Database {
  const pool = new Pool({
    ...connectionOptions(),
    // Each serverless instance gets its own pool, so keep it small and let the provider's pooler do the rest.
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
  // Hosted databases close idle connections; without a listener that would crash the process.
  pool.on("error", (err) => console.error("Idle database connection closed:", err.message));
  return drizzle(pool, { schema });
}

/** Connects on first use, so `next build` works without a database. */
export const db: Database = new Proxy({} as Database, {
  get(_target, prop) {
    globalForDb.ecocareDb ??= connect();
    const value = Reflect.get(globalForDb.ecocareDb, prop);
    return typeof value === "function" ? value.bind(globalForDb.ecocareDb) : value;
  },
});

export { schema };
