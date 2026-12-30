"use client";

import { ExternalLink } from "lucide-react";
import { useSyncExternalStore } from "react";

/** True once the browser has actually kept the session cookie that a sign-in response set. */
export async function sessionKept() {
  try {
    return (await fetch("/api/users/me", { cache: "no-store" })).status !== 401;
  } catch {
    return true; // a network problem is not a cookie problem; the next page will report it
  }
}

const isEmbedded = () => window.self !== window.top;

export const sessionLostMessage = () => isEmbedded()
  ? "Your details were accepted, but this browser does not keep sign-ins inside an embedded preview. Open this page in its own tab and sign in there."
  : "Your details were accepted, but this browser did not keep the sign-in. Allow cookies for this site, then sign in again.";

/** Sessions belong to the tab they start in, so the new tab goes to the sign-in page rather than a used form. */
export function OpenInTab({ href, children = "Open in a new tab" }: { href?: string; children?: string }) {
  return (
    <a className="link inline-flex items-center gap-1.5" href={href ?? (typeof window === "undefined" ? "/login" : window.location.href)} target="_blank" rel="noopener">
      {children}<ExternalLink className="size-4" aria-hidden="true" />
    </a>
  );
}

function probe(): "top" | "embedded" | "blocked" {
  if (!isEmbedded()) return "top";
  const attributes = "Path=/; Secure; SameSite=None; Partitioned";
  try {
    document.cookie = `ecocare_probe=1; ${attributes}`;
    const kept = document.cookie.includes("ecocare_probe=1");
    document.cookie = `ecocare_probe=; Max-Age=0; ${attributes}`;
    return kept ? "embedded" : "blocked";
  } catch {
    return "blocked";
  }
}
let state: ReturnType<typeof probe> | undefined;
const nothing = () => () => {};

/** Only ever appears in hosted previews: the live site refuses to be embedded. */
export function EmbeddedNotice() {
  const where = useSyncExternalStore(nothing, () => (state ??= probe()), () => "top" as const);
  if (where === "top") return null;
  return where === "blocked" ? (
    <div role="alert" className="mb-6 rounded-xl border border-marigold bg-marigold-tint p-4">
      <p className="mb-2 font-semibold">Sign-in is blocked inside this preview</p>
      <p className="mb-3 text-[.9375rem]">Your browser does not keep sign-ins for a site shown inside another site.</p>
      <OpenInTab />
    </div>
  ) : (
    <p className="mb-6 rounded-xl bg-tint p-3.5 text-[.9375rem]">Viewing an embedded preview. Google sign-in needs a full tab. <OpenInTab /></p>
  );
}
