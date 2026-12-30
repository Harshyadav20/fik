"use client";

import { useState } from "react";
import Link from "next/link";
import { getApps, initializeApp } from "firebase/app";
import { GoogleAuthProvider, browserPopupRedirectResolver, initializeAuth, inMemoryPersistence, signInWithPopup, signOut, type Auth } from "firebase/auth";
import { sessionKept, sessionLostMessage } from "./session-check";
import { firebaseWebConfig } from "@/lib/firebase-web-config";
import { googleErrorMessage } from "@/lib/google-flow";
import { portalLoginPath, type LoginPortal } from "@/lib/login-portal";
import { safeNext } from "@/lib/safe-next";

function GoogleMark() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
      <path fill="#4285F4" d="M43.6 24.5c0-1.5-.1-2.9-.4-4.3H24v8.3h10.9a9.3 9.3 0 0 1-4 6.1v5.3h6.8c3.9-3.6 5.9-9 5.9-15.4Z"/>
      <path fill="#34A853" d="M24 44c5.6 0 10.3-1.8 13.7-5l-6.8-5.3c-1.9 1.3-4.2 2-6.9 2-5.4 0-10-3.6-11.7-8.5h-7v5.4A20.7 20.7 0 0 0 24 44Z"/>
      <path fill="#FBBC05" d="M12.3 27.2a12.4 12.4 0 0 1 0-6.4v-5.4h-7a20 20 0 0 0 0 17.2l7-5.4Z"/>
      <path fill="#EA4335" d="M24 12.3c3 0 5.6 1 7.7 3l6-6A20 20 0 0 0 5.3 15.4l7 5.4c1.7-4.9 6.3-8.5 11.7-8.5Z"/>
    </svg>
  );
}

const buttonClass = "flex min-h-12 w-full items-center justify-center gap-3 rounded-lg border border-[#82919a] bg-white px-4 py-3 font-semibold text-ink transition hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";


let auth: Auth | undefined;
function getFirebaseAuth(): Auth {
  const config = firebaseWebConfig();
  if (!config) throw new Error("unavailable");
  const name = "ecocare-google";
  const app = getApps().find(candidate => candidate.name === name) ?? initializeApp(config, name);
  // Do not persist a second long-lived identity session in browser storage. EcoCare owns the cookie session.
  auth ??= initializeAuth(app, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver });
  return auth;
}

function SignInButton({ next, register, portal, enabled, mode }: { next?: string; register?: boolean; portal: LoginPortal; enabled: boolean; mode: "login" | "link" }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [existing, setExisting] = useState(false);
  const label = mode === "link" ? "Connect Google account" : register ? "Sign up with Google" : "Continue with Google";
  const canUse = enabled && Boolean(firebaseWebConfig());

  async function handleGoogle() {
    if (busy || !canUse) return;
    setBusy(true);
    setError(undefined);
    setExisting(false);
    let instance: Auth | undefined;
    let destination: string | undefined;
    try {
      instance = getFirebaseAuth();
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const result = await signInWithPopup(instance, provider);
      const token = await result.user.getIdToken();
      const response = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ idToken: token, mode, portal, next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === "string" ? data.error : googleErrorMessage("failed"));
        setExisting(data.code === "existing_account");
        return;
      }
      destination = safeNext(data.redirectTo);
      if (!destination) setError(googleErrorMessage("failed"));
      else if (!(await sessionKept())) {
        destination = undefined;
        setError(sessionLostMessage());
      }
    } catch (error) {
      const code = (error as { code?: unknown })?.code;
      const key = code === "auth/popup-blocked" ? "popup_blocked" :
        code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request" ? "cancelled" :
        code === "auth/unauthorized-domain" ? "unauthorized_domain" :
        code === "auth/operation-not-allowed" || code === "auth/invalid-api-key" ? "unavailable" :
        "failed";
      setError(googleErrorMessage(key));
    } finally {
      if (instance) await signOut(instance).catch(() => undefined);
      setBusy(false);
    }
    // A full load, so every page sees the new session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (destination) window.location.assign(destination);
  }

  return (
    <>
      <button type="button" className={`${buttonClass}${canUse ? "" : " cursor-not-allowed opacity-60"}`}
        disabled={!canUse || busy} aria-describedby={canUse ? undefined : "google-unavailable"} onClick={handleGoogle}>
        <GoogleMark />{busy ? "Connecting..." : label}
      </button>
      {!canUse && <p id="google-unavailable" className="mt-2 text-sm text-muted">Google sign-in is not configured for this site yet. Use your email and password below.</p>}
      {error && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}
        {existing && <> <Link href={`${portalLoginPath(portal)}?next=%2Fgoogle-link`} className="link">Sign in to connect Google</Link>.</>}
      </p>}
    </>
  );
}

export function GoogleSignIn({ next, register = false, portal = "standard", enabled = true }: { next?: string; register?: boolean; portal?: LoginPortal; enabled?: boolean }) {
  return (
    <div className="mb-6">
      <SignInButton next={next} register={register} portal={portal} enabled={enabled} mode="login" />
      {register && enabled && <p className="mt-2.5 text-sm leading-relaxed text-muted">Continuing creates a volunteer account. By selecting Google, you agree to the <Link className="link" href="/terms">terms</Link> and <Link className="link" href="/privacy">privacy policy</Link>.</p>}
      <div className="mt-5 flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or use your email</div>
    </div>
  );
}

export function GoogleConnectButton() {
  return <SignInButton portal="standard" enabled mode="link" />;
}
