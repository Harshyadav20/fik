"use client";

import { useEffect } from "react";
import { buttonClass } from "@/components/ui";

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main id="main" className="grid min-h-[70dvh] place-content-center justify-items-center gap-3 px-6 text-center">
      <h1 className="text-3xl text-ink">This page could not be loaded</h1>
      <p className="max-w-md text-muted">The problem is on our side. Please try again in a moment.{error.digest && ` Reference: ${error.digest}`}</p>
      <button className={buttonClass("primary", "md", "mt-3")} onClick={() => window.location.reload()}>Try again</button>
    </main>
  );
}
