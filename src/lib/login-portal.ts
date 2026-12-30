import { safeNext } from "./safe-next";

export const LOGIN_PORTALS = ["standard", "admin", "organisation"] as const;
export type LoginPortal = (typeof LOGIN_PORTALS)[number];

export function parseLoginPortal(value: unknown): LoginPortal | undefined {
  return typeof value === "string" && LOGIN_PORTALS.includes(value as LoginPortal) ? value as LoginPortal : undefined;
}

export const portalLoginPath = (portal: LoginPortal) =>
  portal === "admin" ? "/admin/login" : portal === "organisation" ? "/organisation/login" : "/login";

export function portalForPath(value: string | undefined): LoginPortal {
  const next = safeNext(value);
  if (!next) return "standard";
  const path = next.split("?")[0];
  if (path === "/admin" || path.startsWith("/admin/")) return "admin";
  if (path === "/ngo" || path.startsWith("/ngo/") || path === "/organisation" || path.startsWith("/organisation/")) return "organisation";
  return "standard";
}

/** Never let a return URL send a public account through a privileged sign-in or a loop. */
export function portalNext(portal: LoginPortal, value: string | string[] | undefined): string | undefined {
  const next = safeNext(value);
  if (!next) return undefined;
  const path = next.split("?")[0].replace(/\/$/, "");
  if (["/login", "/admin/login", "/organisation/login", "/register", "/forgot-password", "/reset-password"].includes(path)) return undefined;
  if (path === "/google-link") return next;
  if (portal === "organisation") return (path === "/ngo" || path.startsWith("/ngo/")) ? next : undefined;
  return portalForPath(next) === portal ? next : undefined;
}

export function portalLanding(portal: LoginPortal, roleHome: string, next?: string): string {
  return portalNext(portal, next) ?? (portal === "admin" ? "/admin" : portal === "organisation" ? "/ngo" : roleHome);
}
