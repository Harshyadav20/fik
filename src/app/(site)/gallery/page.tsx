import type { Metadata } from "next";
import { Images } from "lucide-react";
import Link from "next/link";
import { GalleryGrid } from "@/components/site/gallery-grid";
import { PageIntro } from "@/components/site/page-intro";
import { PhotoMosaic } from "@/components/site/photo-mosaic";
import { EmptyState, FilterTabs, buttonClass } from "@/components/ui";
import { getGallery } from "@/lib/queries";

export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const selected = type === "photo" || type === "video" ? type : undefined;
  const items = await getGallery({ type: selected });
  return (
    <>
      <PageIntro title="See the work up close">Photos and videos published by coordinators after camps, clean-ups, drives and workshops.</PageIntro>
      <div className="wrap pb-24">
        {(items.length > 0 || selected) && <div className="mb-7"><FilterTabs label="Filter gallery" name="type" value={selected} options={[["photo", "Photos"], ["video", "Videos"]]} path="/gallery" /></div>}
        {items.length ? <GalleryGrid items={items} /> : selected ? (
          <EmptyState icon={Images} title={`No ${selected}s published yet`} action={<Link href="/gallery" className={buttonClass("secondary")}>View everything</Link>} />
        ) : (
          <>
            <PhotoMosaic />
            <div className="mt-12"><EmptyState icon={Images} title="Our first event photos will appear here" action={<Link href="/events" className={buttonClass("primary")}>Find an event</Link>}>Join an upcoming event and be part of the first set.</EmptyState></div>
          </>
        )}
      </div>
    </>
  );
}
