import { SUPABASE_CA } from "./supabase-ca";

/**
 * Resolves the PostgreSQL connection string.
 *
 * The app uses the pooled URL. Migrations prefer a direct (unpooled) URL because
 * they hold a session open. NETLIFY_DATABASE_* are set automatically when a database
 * is connected through Netlify's own integration.
 */
export function databaseUrl({ direct = false, optional = false } = {}): string {
  const pooled = process.env.DATABASE_URL || process.env.NETLIFY_DATABASE_URL;
  const unpooled = process.env.DATABASE_URL_UNPOOLED || process.env.NETLIFY_DATABASE_URL_UNPOOLED;
  const url = (direct && unpooled) || pooled;
  if (!url && !optional) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and add your PostgreSQL connection string.");
  }
  return url ?? "";
}

/** Checks the mistakes people make when pasting a connection string, and says how to fix them. */
function readUrl(value: string): URL {
  if (/\[[^\]]*PASSWORD[^\]]*\]/i.test(value)) {
    throw new Error("The database address still contains the [YOUR-PASSWORD] placeholder. Replace it, brackets included, with your database password.");
  }
  try {
    const url = new URL(value);
    if (/^postgres(ql)?:$/.test(url.protocol) && url.hostname) return url;
  } catch {
    // Explained below.
  }
  throw new Error(
    "The database address is not valid. It should start with postgresql://. If your password contains symbols such as @ # / ? or %, reset it to letters and numbers only, or percent-encode it.",
  );
}

export const isSupabase = (hostname: string) => /\.supabase\.(co|com)$/.test(hostname);

/**
 * Connection settings for the pg driver. Supabase certificates are checked against
 * Supabase's own authority; other providers use the settings in their address.
 */
export function connectionOptions(options: { direct?: boolean } = {}): { connectionString: string; ssl?: { ca: string[] } } {
  const value = databaseUrl(options);
  const url = readUrl(value);
  if (!isSupabase(url.hostname)) return { connectionString: value };
  // Settings in the address would override the certificate below.
  for (const name of ["sslmode", "sslrootcert", "uselibpqcompat", "pgbouncer"]) url.searchParams.delete(name);
  return { connectionString: url.toString(), ssl: { ca: SUPABASE_CA } };
}
