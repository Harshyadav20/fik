import Link from "next/link";
import { Logo, buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-content-center justify-items-center gap-4 px-6 text-center">
      <Logo />
      <h1 className="mt-6 text-4xl text-ink">We could not find that page</h1>
      <p className="max-w-md text-muted">Check the address, or continue from one of these pages.</p>
      <div className="mt-3 flex gap-2">
        <Link href="/" className={buttonClass("primary")}>Go to the home page</Link>
        <Link href="/events" className={buttonClass("secondary")}>See events</Link>
      </div>
    </main>
  );
}
