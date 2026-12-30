import Link from "next/link";
import type { ReactNode } from "react";
import { SplitPhoto } from "./page-intro";

export function Breadcrumb({ items, className = "mb-5" }: { items: [href: string, label: string][]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 text-[.9375rem] font-medium text-muted">
        {items.map(([href, label], i) => (
          <li key={href} className="flex items-center gap-2">{i > 0 && <span aria-hidden="true">/</span>}<Link href={href} className="py-1 hover:text-brand hover:underline hover:underline-offset-4">{label}</Link></li>
        ))}
      </ol>
    </nav>
  );
}

/** The top of a detail page: where you are, what it is, and its photo. */
export function PhotoHero({ image, trail, title, children }: { image: string | null; trail: [string, string][]; title: string; children: ReactNode }) {
  return (
    <header className="border-b border-line bg-white">
      <div className={image ? "wrap grid gap-x-14 gap-y-8 py-8 sm:py-12 lg:grid-cols-[1.1fr_1fr] lg:items-center" : "wrap py-10 sm:py-14"}>
        <div className="min-w-0">
          <Breadcrumb items={trail} />
          <h1 className="title break-words">{title}</h1>
          {children}
        </div>
        {image && <SplitPhoto src={image} alt="" />}
      </div>
    </header>
  );
}
