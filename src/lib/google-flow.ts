import { z } from "zod";

export type GoogleIdentity = { subject: string; email: string; name: string };

export class GoogleAuthError extends Error {
  constructor(public reason: string) { super(reason); }
}

const claimsSchema = z.object({
  sub: z.string().min(1).max(128),
  aud: z.string(),
  iss: z.string(),
  exp: z.number().int(),
  iat: z.number().int(),
  auth_time: z.number().int(),
  email: z.email().max(254),
  email_verified: z.literal(true),
  name: z.string().optional(),
  firebase: z.object({
    sign_in_provider: z.literal("google.com"),
    identities: z.object({ "google.com": z.array(z.string().min(1).max(255)).length(1) }),
    tenant: z.string().optional(),
  }),
});

/**
 * Extra provider and freshness policy after cryptographic Firebase Admin ID-token verification.
 * Google provider ID (not Firebase UID or email) preserves existing verified Google associations.
 * Never use Firebase custom claims to determine an EcoCare role.
 */
export function verifiedFirebaseGoogleIdentity(decoded: unknown, projectId: string, now = Date.now()): GoogleIdentity | null {
  const parsed = claimsSchema.safeParse(decoded);
  if (!parsed.success) return null;
  const token = parsed.data;
  const current = Math.floor(now / 1000);
  // A fresh popup must have signed the user in recently: the old Firebase session alone cannot create a new local session.
  if (token.aud !== projectId || token.iss !== `https://securetoken.google.com/${projectId}` ||
      token.exp <= current || token.iat > current + 60 || token.auth_time > current + 60 ||
      token.auth_time > token.iat + 60 || token.exp <= token.iat || token.auth_time < current - 600 ||
      token.firebase.tenant) return null;
  const email = token.email.toLowerCase();
  const supplied = token.name?.trim().slice(0, 100) ?? "";
  const name = supplied.length >= 2 ? supplied : email.slice(0, email.lastIndexOf("@")).slice(0, 100) || "Volunteer";
  return { subject: token.firebase.identities["google.com"][0], email, name };
}

export const GOOGLE_ERRORS: Record<string, string> = {
  cancelled: "Google sign-in was cancelled. You can try again.",
  invitation_waiting: "This email has a private setup link from EcoCare waiting. Open that link first, then connect Google from your account.",
  unauthorized_domain: "Google sign-in is not enabled for this web address yet. Use your email and password for now.",
  unreachable: "This site could not reach Google to confirm your sign-in. Use your email and password for now.",
  popup_blocked: "Your browser blocked the Google pop-up. Allow pop-ups for this site or use your password.",
  expired: "Your Google sign-in expired. Please try signing in again.",
  existing_account: "This email already belongs to an EcoCare account. Sign in with your password first, then connect Google to keep your existing account.",
  different_account: "Choose the Google account whose email matches your signed-in EcoCare account.",
  linked_elsewhere: "This Google or EcoCare account is already linked to another sign-in. Contact support.",
  inactive: "This EcoCare account is deactivated. Please contact an administrator.",
  unverified: "A verified Google account is required. Please try again or sign in with your EcoCare password.",
  portal_forbidden: "This Google account does not have access to this portal. Use the correct authorised account or contact EcoCare.",
  unavailable: "Google sign-in is not configured for this site yet. You can continue with your email and password.",
  failed: "We could not complete Google sign-in. Please try again or use your password.",
};

export function googleErrorMessage(value: unknown): string | undefined {
  return typeof value === "string" && Object.hasOwn(GOOGLE_ERRORS, value) ? GOOGLE_ERRORS[value] : undefined;
}
