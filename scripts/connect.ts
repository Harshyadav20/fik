import "dotenv/config";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import * as schema from "../src/db/schema";
import { connectionOptions } from "../src/db/url";

type Failure = { code?: string; message?: string; cause?: unknown };

/** Turns the usual connection failures into something a person can act on. */
function explain(err: unknown): string {
  const { code = "", message = String(err) } = (err ?? {}) as Failure;
  if (code === "28P01" || /password authentication failed|SASL/i.test(message)) {
    return "The database refused the password. Check it, or reset it in Supabase under Database settings, then update .env.";
  }
  if (/tenant or user not found|ENOIDENTIFIER/i.test(message)) {
    return "Supabase does not recognise this user. For a pooler address it must look like postgres.your-project-ref. Copy the whole address again from Connect.";
  }
  if (["ENOTFOUND", "ENETUNREACH", "EHOSTUNREACH", "EAI_AGAIN"].includes(code)) {
    return `The database host could not be reached (${code}). Supabase's direct address needs IPv6, so use the Session pooler address from Connect. Also check that the project is not paused.`;
  }
  if (code === "ECONNREFUSED" || code === "ETIMEDOUT" || /timeout/i.test(message)) {
    return "The database did not answer. Check the address and port, and that the project is not paused.";
  }
  return message;
}

/** One direct connection for a script, closed when the work ends. */
export async function withDatabase(work: (db: NodePgDatabase<typeof schema>) => Promise<void>) {
  let client: Client | undefined;
  try {
    client = new Client({ ...connectionOptions({ direct: true }), connectionTimeoutMillis: 15_000 });
    await client.connect();
    await work(drizzle(client, { schema }));
  } catch (err) {
    const cause = (err as Failure)?.cause;
    console.error(explain(cause ?? err));
    process.exitCode = 1;
  } finally {
    await client?.end().catch(() => {});
  }
}
