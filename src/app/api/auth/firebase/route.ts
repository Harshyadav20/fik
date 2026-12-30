import { z } from "zod";
import { ApiError, parseBody, publicRoute } from "@/lib/api";
import { firebaseGoogleConfig, linkGoogleAccount, signInWithFirebaseGoogle, verifyFirebaseGoogleToken } from "@/lib/firebase-google";
import { GoogleAuthError, googleErrorMessage } from "@/lib/google-flow";
import { LOGIN_PORTALS, portalLanding } from "@/lib/login-portal";
import { ROLE_HOME } from "@/lib/constants";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { hashToken } from "@/lib/crypto";
import { NextResponse } from "next/server";

const schema = z.object({
  idToken: z.string().min(100).max(12000).regex(/^[\w-]+\.[\w-]+\.[\w-]+$/),
  mode: z.enum(["login", "link"]).default("login"),
  portal: z.enum(LOGIN_PORTALS).default("standard"),
  next: z.string().max(2048).optional(),
}).strict();

export const POST = publicRoute(async ({ req, user }) => {
  if (!firebaseGoogleConfig()) throw new ApiError(503, googleErrorMessage("unavailable")!);
  // For this bearer-token exchange a browser must explicitly prove the request came from this origin.
  // A cross-origin page cannot establish a local session with an attacker-controlled Firebase account.
  const canonical = process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || req.nextUrl.origin;
  if (req.headers.get("origin") !== new URL(canonical).origin) throw new ApiError(403, "The sign-in request is not from this site.");
  const { idToken, mode, portal, next } = await parseBody(req, schema);
  if (mode === "link" && !user) throw new ApiError(401, "Sign in to EcoCare before linking Google.");
  if (mode === "login" && user) throw new ApiError(409, "Sign out of your current EcoCare account first.");

  await rateLimit(`firebase-google:${clientIp(req)}`, 40, 900);
  // Never put a raw ID token in rate-limit rows, logs or error responses.
  await rateLimit(`firebase-token:${hashToken(idToken)}`, 5, 900);
  if (user) await rateLimit(`firebase-link:${user.id}`, 10, 900);
  try {
    const verified = await verifyFirebaseGoogleToken(idToken);
    if (mode === "link" && user) {
      await linkGoogleAccount(user, verified);
      return NextResponse.json({ redirectTo: "/google-link?connected=1" }, { headers: { "Cache-Control": "no-store" } });
    }
    await rateLimit(`firebase-user:${hashToken(verified.subject)}`, 20, 900);
    const account = await signInWithFirebaseGoogle(verified, portal);
    await createSession(account.id);
    return NextResponse.json({ redirectTo: portalLanding(portal, ROLE_HOME[account.role], next) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (!(error instanceof GoogleAuthError)) throw error;
    const status = ["unavailable", "unreachable"].includes(error.reason) ? 503 : ["existing_account", "invitation_waiting"].includes(error.reason) ? 409 :
      ["inactive", "portal_forbidden", "different_account", "linked_elsewhere"].includes(error.reason) ? 403 : 401;
    return NextResponse.json({ error: googleErrorMessage(error.reason) ?? googleErrorMessage("failed"), code: error.reason },
      { status, headers: { "Cache-Control": "no-store" } });
  }
});
