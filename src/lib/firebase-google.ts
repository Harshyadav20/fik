import "server-only";
import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { db } from "@/db";
import { firebaseWebConfig } from "./firebase-web-config";
import { GoogleAuthError, verifiedFirebaseGoogleIdentity, type GoogleIdentity } from "./google-flow";
import { isGoogleIdentityLinked, linkGoogleIdentity, signInGoogleAccount } from "./google-account-service";
import type { SessionUser } from "./session";
import type { LoginPortal } from "./login-portal";

const appName = "ecocare-firebase-verifier";

/** Only the explicitly configured Firebase project's Google identity can establish an EcoCare session. */
export function firebaseGoogleConfig() {
  const web = firebaseWebConfig();
  if (!web || process.env.FIREBASE_AUTH_EMULATOR_HOST) return null;
  const fixedProject = process.env.FIREBASE_PROJECT_ID?.trim();
  if (fixedProject && fixedProject !== web.projectId) return null;
  return web;
}

export async function verifyFirebaseGoogleToken(token: string): Promise<GoogleIdentity> {
  const config = firebaseGoogleConfig();
  if (!config) throw new GoogleAuthError("unavailable");
  try {
    // No service-account key is required for standard JWT verification: the Admin SDK validates
    // the RS256 signature using Google's public certificates, issuer, audience, expiry and subject.
    const app = getApps().find(candidate => candidate.name === appName) ??
      initializeApp({ projectId: config.projectId }, appName);
    const claims = await getAuth(app).verifyIdToken(token);
    const identity = verifiedFirebaseGoogleIdentity(claims, config.projectId);
    if (!identity) throw new GoogleAuthError("unverified");
    return identity;
  } catch (error) {
    if (error instanceof GoogleAuthError) throw error;
    const { code, message } = error as { code?: unknown; message?: unknown };
    // Without Google's public keys nothing can be verified, so sign-in is still refused. Only the explanation differs.
    if (/error while making request|error fetching public keys/i.test(String(message))) throw new GoogleAuthError("unreachable");
    throw new GoogleAuthError(code === "auth/id-token-expired" ? "expired" : "unverified");
  }
}

export const signInWithFirebaseGoogle = (identity: GoogleIdentity, portal: LoginPortal) => signInGoogleAccount(db, identity, portal);
export const googleIsLinked = (userId: string) => isGoogleIdentityLinked(db, userId);
export const linkGoogleAccount = (user: SessionUser, identity: GoogleIdentity) => linkGoogleIdentity(db, user, identity);
