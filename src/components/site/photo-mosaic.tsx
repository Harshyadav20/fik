import clsx from "clsx";
import { Photo } from "./photo";

/** Stands in for the gallery until coordinators publish real photos, and says so. */
const ILLUSTRATIVE = [
  ["/images/hero.jpg", "Volunteers carrying sacks along a beach at sunrise"],
  ["/images/v3/clothing-drive.jpg", "Two volunteers folding donated clothes"],
  ["/images/v3/rainwater-harvesting.jpg", "Residents learning how a rooftop rainwater tank works"],
  ["/images/about.jpg", "Volunteers planting saplings on a hillside"],
  ["/images/v3/plastic-recycling.jpg", "Volunteers sorting plastic bottles into crates"],
] as const;

export function PhotoMosaic({ photos }: { photos?: { url: string; caption: string }[] }) {
  const items = photos ? photos.map((p) => [p.url, p.caption] as const) : ILLUSTRATIVE;
  return (
    <figure>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-[15rem_15rem]">
        {items.slice(0, 5).map(([src, alt], i) => (
          <div key={src} className={clsx("relative overflow-hidden rounded-2xl bg-tint", i === 0 ? "aspect-[3/2] max-lg:col-span-2 lg:col-span-2 lg:row-span-2 lg:aspect-auto" : "aspect-[4/3] lg:aspect-auto")}>
            <Photo src={src} alt={alt} sizes={i === 0 ? "(min-width: 1024px) 40rem, 100vw" : "(min-width: 1024px) 20rem, 50vw"} className="object-cover" />
          </div>
        ))}
      </div>
      {!photos && <figcaption className="mt-3 text-sm text-muted">Illustrative photos. Pictures from our own events will replace them as coordinators publish them.</figcaption>}
    </figure>
  );
}
