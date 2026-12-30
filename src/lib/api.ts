import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { Role } from "@/db/schema";
import { getCurrentUser, type SessionUser } from "./session";

/** An error whose message is safe to show to the person using the site. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const notFound = (what = "Record") => new ApiError(404, `${what} not found.`);
export const forbidden = () => new ApiError(403, "You do not have permission to do that.");

type Ctx<P> = { req: NextRequest; params: P };
type Handler<P> = (req: NextRequest, ctx: { params: Promise<P> }) => Promise<Response>;

/** Browsers always send Origin on cross-site writes, so a mismatch means the request is forged. */
function assertSameOrigin(req: NextRequest) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  if (!origin) return;
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    throw forbidden();
  }
  const allowed = [req.headers.get("x-forwarded-host"), req.headers.get("host")];
  if (process.env.NEXT_PUBLIC_SITE_URL) allowed.push(new URL(process.env.NEXT_PUBLIC_SITE_URL).host);
  if (!allowed.includes(host)) throw forbidden();
}

function toResponse(err: unknown): Response {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: err.message, fields: err.fields }, { status: err.status });
  }
  if (err instanceof z.ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of err.issues) fields[String(issue.path[0] ?? "form")] ??= issue.message;
    return NextResponse.json({ error: "Please check the highlighted fields.", fields }, { status: 422 });
  }
  const code = (err as { cause?: { code?: string }; code?: string })?.cause?.code ?? (err as { code?: string })?.code;
  if (code === "23505") return NextResponse.json({ error: "That already exists." }, { status: 409 });
  if (code === "23503") {
    return NextResponse.json({ error: "This is linked to other records, so it cannot be changed." }, { status: 409 });
  }
  console.error("Unhandled API error:", err);
  return NextResponse.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
}

function run<P>(fn: (ctx: Ctx<P>) => Promise<unknown>): Handler<P> {
  return async (req, ctx) => {
    try {
      assertSameOrigin(req);
      const result = await fn({ req, params: await ctx.params });
      return result instanceof Response ? result : NextResponse.json(result ?? { ok: true });
    } catch (err) {
      return toResponse(err);
    }
  };
}

/** Anyone may call it. `user` is present when signed in. */
export function publicRoute<P = object>(fn: (ctx: Ctx<P> & { user: SessionUser | null }) => Promise<unknown>) {
  return run<P>(async (ctx) => fn({ ...ctx, user: await getCurrentUser() }));
}

/** Requires a signed-in user, optionally with one of the given roles. */
export function authRoute<P = object>(
  roles: Role[] | "any",
  fn: (ctx: Ctx<P> & { user: SessionUser }) => Promise<unknown>,
) {
  return run<P>(async (ctx) => {
    const user = await getCurrentUser();
    if (!user) throw new ApiError(401, "Please log in to continue.");
    if (roles !== "any" && !roles.includes(user.role)) throw forbidden();
    return fn({ ...ctx, user });
  });
}

async function readJson(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "The request body must be valid JSON.");
  }
}

export async function parseBody<S extends z.ZodType>(req: NextRequest, schema: S): Promise<z.output<S>> {
  return schema.parse(await readJson(req));
}

/**
 * Validates a partial update and keeps only the fields that were actually sent, so
 * schema defaults and blank-to-null rules can never overwrite a column the caller left out.
 */
export async function parsePatch<S extends z.ZodObject>(req: NextRequest, schema: S): Promise<Partial<z.output<S>>> {
  const body = await readJson(req);
  const parsed = schema.partial().parse(body) as Record<string, unknown>;
  const sent = Object.fromEntries(Object.entries(parsed).filter(([k, v]) => k in (body as object) && v !== undefined));
  if (Object.keys(sent).length === 0) throw new ApiError(422, "There is nothing to update.");
  return sent as Partial<z.output<S>>;
}

export function parseQuery<S extends z.ZodType>(req: NextRequest, schema: S): z.output<S> {
  return schema.parse(Object.fromEntries(req.nextUrl.searchParams));
}

export function parseId(id: string, what?: string): string {
  if (!z.uuid().safeParse(id).success) throw notFound(what);
  return id;
}
