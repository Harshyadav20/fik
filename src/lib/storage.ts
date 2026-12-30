import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { ApiError } from "./api";
import { MAX_IMAGE_BYTES, deleteFromSupabase, supabaseStorage, uploadToSupabase } from "./supabase-storage";

/** Netlify Functions accept about 4.5 MB of binary, so stay below that. The browser shrinks photos first. */
export const MAX_UPLOAD_BYTES = MAX_IMAGE_BYTES;
export const UPLOAD_DIR = path.join(process.cwd(), ".uploads");

export type StoredFile = { url: string; key: string };

const cloudinary = () => {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  return cloud && key && secret ? { cloud, key, secret } : null;
};
/** Disk storage is for local development only: serverless hosts discard written files. */
const localAllowed = () => process.env.UPLOAD_DRIVER === "local" && !process.env.NETLIFY;

export const storageConfigured = () => Boolean(supabaseStorage() || cloudinary()) || localAllowed();

/** Trusts the file's own signature, not the name or type the browser claims. */
export function sniffImage(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  return null;
}

function sign(params: Record<string, string>, secret: string) {
  const payload = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(payload + secret).digest("hex");
}

async function callCloudinary(action: "upload" | "destroy", params: Record<string, string>, file?: Blob) {
  const account = cloudinary()!;
  const signed = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  const form = new FormData();
  for (const [k, v] of Object.entries(signed)) form.set(k, v);
  form.set("api_key", account.key);
  form.set("signature", sign(signed, account.secret));
  if (file) form.set("file", file);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${account.cloud}/image/${action}`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Cloudinary ${action} failed (${res.status}): ${await res.text()}`);
  return res.json();
}

export async function storeImage(file: unknown): Promise<StoredFile> {
  if (!(file instanceof File) || file.size === 0) {
    throw new ApiError(422, "Please check the highlighted fields.", { file: "Choose an image." });
  }
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, "The image is too large. Use one under 4 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type) throw new ApiError(415, "Use a JPG, PNG or WebP image.");
  if (!storageConfigured()) {
    throw new ApiError(503, "Image storage is not set up yet. Add the Supabase settings described in docs/SUPABASE.md.");
  }

  if (supabaseStorage() || cloudinary()) {
    try {
      if (supabaseStorage()) return await uploadToSupabase(randomUUID(), type, bytes);
      const result = await callCloudinary("upload", { folder: "ecocare" }, new Blob([bytes]));
      return { url: result.secure_url, key: result.public_id };
    } catch (err) {
      console.error(err);
      throw new ApiError(502, "The image service did not accept the upload. Please try again.");
    }
  }
  const name = `${randomUUID()}.${type}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), bytes);
  return { url: `/uploads/${name}`, key: name };
}

/** Best effort: a leftover file is harmless, a failed delete request is not. */
export async function removeImage(key: string | null) {
  if (!key) return;
  try {
    if (supabaseStorage()) await deleteFromSupabase(key);
    else if (cloudinary()) await callCloudinary("destroy", { public_id: key });
    else if (localAllowed()) await rm(path.join(UPLOAD_DIR, path.basename(key)), { force: true });
  } catch (err) {
    console.error("Could not remove stored image:", err);
  }
}
