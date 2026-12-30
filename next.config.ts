import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Only relax framing for hosted previews that show the site inside an iframe.
const allowEmbed = isDev || process.env.ALLOW_EMBED === "true";

// Only broaden CSP when the configured Firebase Auth helper has a valid HTTPS host.
const rawFirebaseDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim();
const firebaseOrigin = rawFirebaseDomain && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(rawFirebaseDomain) ? `https://${rawFirebaseDomain}` : null;
const firebaseConnect = firebaseOrigin ? ` ${firebaseOrigin} https://apis.google.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com https://www.gstatic.com https://ssl.gstatic.com` : "";
const firebaseScripts = firebaseOrigin ? " https://apis.google.com https://www.gstatic.com https://ssl.gstatic.com" : "";
const firebaseFrames = firebaseOrigin ? ` ${firebaseOrigin} https://accounts.google.com` : "";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${firebaseScripts}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  "media-src 'self' https:",
  `connect-src 'self'${firebaseConnect}`,
  `frame-src https://www.youtube-nocookie.com https://player.vimeo.com${firebaseFrames}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(allowEmbed ? [] : ["frame-ancestors 'none'"]),
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { formats: ["image/webp"] },
  allowedDevOrigins: process.env.DEV_ORIGINS?.split(",") ?? [],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          ...(firebaseOrigin ? [{ key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" }] : []),
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          ...(allowEmbed ? [] : [{ key: "X-Frame-Options", value: "DENY" }]),
        ],
      },
    ];
  },
};

export default nextConfig;
