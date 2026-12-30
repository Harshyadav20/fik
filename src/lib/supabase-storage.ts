/** Supabase Storage over its HTTP API. Used by the server and the setup script, never by the browser. */

export const BUCKET = "ecocare";
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

export function supabaseStorage() {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  return url && key ? { url, key } : null;
}

async function call(method: string, path: string, body?: BodyInit, headers: Record<string, string> = {}) {
  const account = supabaseStorage();
  if (!account) throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY are not set.");
  if (account.key.startsWith("sb_publishable_")) {
    throw new Error("SUPABASE_SECRET_KEY holds the publishable key. Use the secret key, which starts with sb_secret_.");
  }
  return fetch(`${account.url}/storage/v1/${path}`, {
    method,
    body,
    signal: AbortSignal.timeout(20_000),
    headers: {
      apikey: account.key,
      // Older service_role keys are JWTs and go here too. New sb_secret_ keys are refused in this header.
      ...(account.key.startsWith("eyJ") ? { Authorization: `Bearer ${account.key}` } : {}),
      ...headers,
    },
  });
}

async function expectOk(res: Response, what: string) {
  if (!res.ok) throw new Error(`Supabase Storage ${what} failed (${res.status}): ${await res.text()}`);
}

const json = { "Content-Type": "application/json" };

/** Creates the public photo bucket, or leaves it alone if it is already there. */
export async function ensureBucket(): Promise<"created" | "exists"> {
  if ((await call("GET", `bucket/${BUCKET}`)).ok) return "exists";
  const settings = { id: BUCKET, name: BUCKET, public: true, file_size_limit: MAX_IMAGE_BYTES, allowed_mime_types: Object.values(TYPES) };
  await expectOk(await call("POST", "bucket", JSON.stringify(settings), json), "bucket creation");
  return "created";
}

export async function uploadToSupabase(name: string, type: keyof typeof TYPES, bytes: Uint8Array<ArrayBuffer>) {
  const key = `photos/${name}.${type}`;
  const headers = { "Content-Type": TYPES[type], "Cache-Control": "max-age=31536000" };
  await expectOk(await call("POST", `object/${BUCKET}/${key}`, bytes, headers), "upload");
  return { url: `${supabaseStorage()!.url}/storage/v1/object/public/${BUCKET}/${key}`, key };
}

export async function deleteFromSupabase(key: string) {
  await expectOk(await call("DELETE", `object/${BUCKET}`, JSON.stringify({ prefixes: [key] }), json), "delete");
}
