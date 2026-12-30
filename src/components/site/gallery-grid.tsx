"use client";

import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { videoEmbedUrl } from "@/lib/video";

type Item = { id: string; type: "photo" | "video"; url: string; caption: string };

function thumbnail(item: Item) {
  if (item.type === "photo") return item.url;
  const id = videoEmbedUrl(item.url)?.match(/embed\/([\w-]+)$/)?.[1];
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

export function GalleryGrid({ items }: { items: Item[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const item = index === null ? null : items[index];
  const step = (by: number) => setIndex((i) => (i === null ? i : (i + by + items.length) % items.length));

  useEffect(() => {
    if (index !== null && !dialog.current?.open) dialog.current?.showModal();
  }, [index]);

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it, i) => {
          const thumb = thumbnail(it);
          return (
            <li key={it.id}>
              <button type="button" onClick={() => setIndex(i)} className="group block w-full text-left">
                <span className="relative block aspect-4/3 overflow-hidden rounded-2xl bg-ink">
                  {thumb && <img src={thumb} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />}
                  {it.type === "video" && (
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="grid size-14 place-items-center rounded-full bg-white text-brand"><Play className="ml-0.5" aria-hidden="true" /></span>
                    </span>
                  )}
                </span>
                <span className="block py-3 font-medium">
                  {it.type === "video" && <span className="sr-only">Video: </span>}{it.caption}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <dialog
        ref={dialog}
        aria-label={item?.caption}
        onClose={() => setIndex(null)}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); }}
        className="on-dark w-[min(64rem,calc(100vw-1.5rem))] rounded-2xl bg-ink p-3 text-white"
      >
        {item && (
          <>
            {item.type === "photo"
              ? <img src={item.url} alt={item.caption} className="max-h-[75dvh] w-full rounded-md object-contain" />
              : <iframe title={item.caption} src={videoEmbedUrl(item.url) ?? ""} className="aspect-video w-full rounded-md" allow="fullscreen; picture-in-picture" allowFullScreen />}
            <div className="flex items-center justify-between gap-3 px-2 pt-3">
              <p className="font-medium">{item.caption}</p>
              <div className="flex shrink-0 gap-1">
                {items.length > 1 && (
                  <>
                    <button type="button" aria-label="Previous" className="rounded-md p-2.5 hover:bg-white/15" onClick={() => step(-1)}><ChevronLeft /></button>
                    <button type="button" aria-label="Next" className="rounded-md p-2.5 hover:bg-white/15" onClick={() => step(1)}><ChevronRight /></button>
                  </>
                )}
                <button type="button" aria-label="Close" className="rounded-md p-2.5 hover:bg-white/15" onClick={() => dialog.current?.close()}><X /></button>
              </div>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
