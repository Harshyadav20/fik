import type { Metadata, Viewport } from "next";
import { Toaster } from "@/components/toaster";
import { SITE_NAME, SITE_SUBTITLE } from "@/lib/constants";
import "./globals.css";

/** Every page reads live data or the session, so nothing is prerendered at build time. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || "http://localhost:3000"),
  title: { default: `${SITE_NAME}: ${SITE_SUBTITLE}`, template: `%s | ${SITE_NAME}` },
  description: "Find volunteer events, community campaigns and NGO partners near you.",
  openGraph: { siteName: SITE_NAME, type: "website", images: ["/images/v3/hero-community.jpg"] },
};

export const viewport: Viewport = { themeColor: "#f8f7f3" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow-card">
          Skip to content
        </a>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
