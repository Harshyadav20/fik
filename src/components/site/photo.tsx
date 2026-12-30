import Image from "next/image";

/** Bundled photos go through the image optimiser; uploaded ones are served as they are. */
export function Photo({ src, alt, sizes, className, priority }: {
  src: string; alt: string; sizes: string; className?: string; priority?: boolean;
}) {
  return src.startsWith("/images/")
    ? <Image src={src} alt={alt} fill sizes={sizes} className={className} priority={priority} />
    : <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} className={`absolute inset-0 size-full ${className ?? ""}`} />;
}
