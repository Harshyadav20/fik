import clsx from "clsx";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { Kind } from "@/lib/constants";
import { KIND_ICONS } from "./icons";
import { Photo } from "./photo";

type Item = { id: string; slug: string; title: string; summary: string; imageUrl: string | null; kind: Kind };

/** Photo tiles in an uneven grid. With six items, the first and last are the wide ones. */
export function InitiativeMosaic({ items }: { items: Item[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {items.map((item, i) => {
        const wide = items.length === 6 && (i === 0 || i === 5);
        const Icon = KIND_ICONS[item.kind];
        return (
          <li key={item.id} className={clsx(wide && "col-span-2")}>
            <Link href={`/activities/${item.slug}`} className="on-dark group relative flex h-60 flex-col justify-between overflow-hidden rounded-2xl bg-ink p-4 text-white sm:h-80 sm:p-5">
              {item.imageUrl && <Photo src={item.imageUrl} alt="" sizes={wide ? "(min-width: 1024px) 40rem, 100vw" : "(min-width: 1024px) 20rem, 50vw"} className="object-cover object-[50%_25%] transition-transform duration-700 group-hover:scale-[1.04]" />}
              <span className="absolute inset-0 bg-linear-to-t from-ink via-ink/35 via-45% to-transparent" aria-hidden="true" />
              <span className="relative grid size-10 place-items-center self-end rounded-md bg-white text-ink transition-colors group-hover:bg-marigold"><ArrowUpRight className="size-5" aria-hidden="true" /></span>
              <span className="relative">
                <Icon className="mb-2 size-6 text-marigold" aria-hidden="true" />
                <b className="block text-lg font-bold leading-tight tracking-tight sm:text-xl">{item.title.split(" ").map((w, n) => <span key={n}>{n > 0 && " "}<span className="whitespace-nowrap">{w}</span></span>)}</b>
                {wide && <span className="mt-1.5 block max-w-md leading-snug text-white/90 max-sm:text-[.9375rem]">{item.summary}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
