import { readFile } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/storage";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Serves images saved by the local development driver. Unused once Supabase Storage or Cloudinary is set. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = file.match(/^[0-9a-f-]{36}\.(jpg|png|webp)$/);
  if (!match) return new Response("Not found", { status: 404 });
  try {
    const bytes = await readFile(path.join(UPLOAD_DIR, file));
    return new Response(bytes, {
      headers: { "Content-Type": TYPES[match[1]], "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
