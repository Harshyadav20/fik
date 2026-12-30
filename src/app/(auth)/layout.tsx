import { Award, CalendarCheck, Clock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { EmbeddedNotice } from "@/components/forms/session-check";
import { Logo } from "@/components/ui";

const POINTS = [[CalendarCheck, "Reserve places at events"], [Clock, "Track your volunteer hours"], [Award, "Download your certificates"]] as const;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col px-5 py-5 sm:px-10">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="EcoCare Mission home"><Logo /></Link>
          <Link href="/" className="flex min-h-11 items-center font-semibold text-muted hover:text-ink">Back to website</Link>
        </div>
        <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12"><EmbeddedNotice />{children}</main>
      </div>
      <aside className="on-dark sticky top-0 hidden h-dvh p-4 pl-0 lg:block">
        <div className="relative flex h-full flex-col justify-end overflow-hidden rounded-2xl bg-ink text-white">
          <Image src="/images/v3/volunteers-portrait.jpg" alt="" fill priority sizes="50vw" className="object-cover object-[50%_20%]" />
          <span className="absolute inset-0 bg-linear-to-t from-ink via-ink/40 via-40% to-transparent" aria-hidden="true" />
          <div className="relative p-9 xl:p-12">
            <p className="text-[2rem] font-bold leading-tight tracking-tight">Your time. Their future.</p>
            <ul className="mt-5 space-y-2.5">{POINTS.map(([Icon, text]) => <li key={text} className="flex items-center gap-3"><Icon className="size-5 text-marigold" aria-hidden="true" />{text}</li>)}</ul>
            <p className="mt-6 text-xs text-white/75">Illustrative photo</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
