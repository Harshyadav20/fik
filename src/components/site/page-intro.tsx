import type { ReactNode } from "react";
import { Photo } from "./photo";

/** The top of a public page. With a photo it splits in two; without one the text leads straight into the content. */
export function PageIntro({ title, children, image, alt = "", crop, actions }: { title: string; children?: ReactNode; image?: string; alt?: string; crop?: string; actions?: ReactNode }) {
  const text = (
    <>
      <h1 className="title max-w-3xl break-words">{title}</h1>
      {children && <p className="mt-4 max-w-2xl text-lg text-muted">{children}</p>}
      {actions && <div className="mt-7 flex flex-wrap gap-3">{actions}</div>}
    </>
  );
  if (!image) return <header className="wrap pb-9 pt-10 sm:pt-16">{text}</header>;
  return (
    <header className="wrap grid gap-x-14 gap-y-8 pb-14 pt-10 sm:pt-14 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:pb-20">
      <div>{text}</div>
      <SplitPhoto src={image} alt={alt} crop={crop} />
    </header>
  );
}

export function SplitPhoto({ src, alt, crop = "50% 50%" }: { src: string; alt: string; crop?: string }) {
  return (
    <figure className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-tint [&_img]:object-(--crop)" style={{ "--crop": crop } as React.CSSProperties}>
      <Photo src={src} alt={alt} priority sizes="(min-width: 1024px) 42rem, 100vw" className="object-cover" />
      {src.startsWith("/images/") && <figcaption className="absolute bottom-3 right-3 rounded-md bg-ink/75 px-2.5 py-1 text-xs font-medium text-white">Illustrative photo</figcaption>}
    </figure>
  );
}
