import { ActionButton } from "@/components/forms/action-button";
import { ApiForm } from "@/components/forms/api-form";
import { Field, PhotoInput, Select } from "@/components/forms/fields";
import type { Option } from "@/lib/options";
import { Modal } from "@/components/modal";
import { EmptyState, StatusBadge } from "@/components/ui";
import { initiativeName } from "@/lib/initiatives";
import { storageConfigured } from "@/lib/storage";
import { videoEmbedUrl } from "@/lib/video";

type Item = {
  id: string; type: "photo" | "video"; url: string; caption: string; isPublished: boolean;
  event: { title: string } | null; activity: { title: string } | null;
};

/** Pass `eventId` to attach uploads to one event, or option lists to let the uploader choose. */
export function GalleryManager({ items, eventId, events, activities }: {
  items: Item[]; eventId?: string; events?: Option[]; activities?: Option[];
}) {
  const links = eventId ? <input type="hidden" name="eventId" value={eventId} /> : (
    <>
      {activities && <Select label="Initiative" name="activityId" placeholder="None" options={activities} hint="Skip this if you choose an event." />}
      {events && <Select label="Event" name="eventId" placeholder={activities ? "None" : "Choose an event"} required={!activities} options={events} />}
    </>
  );
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <Modal trigger="Upload photo" title="Upload a photo" variant="primary" size="md">
          {storageConfigured() ? (
            <ApiForm action="/api/gallery" submitLabel="Upload" multipart>
              <PhotoInput label="Photo" name="file" />
              <Field label="Caption" name="caption" required minLength={3} maxLength={200} hint="Also read aloud to people who cannot see the photo." />
              {links}
            </ApiForm>
          ) : <p>Image storage is not set up yet. Add the Supabase settings described in docs/SUPABASE.md, then upload photos here.</p>}
        </Modal>
        <Modal trigger="Add video" title="Add a video" size="md">
          <ApiForm action="/api/gallery" submitLabel="Add video">
            <Field label="YouTube or Vimeo link" name="url" type="url" required placeholder="https://" />
            <Field label="Caption" name="caption" required minLength={3} maxLength={200} />
            {links}
          </ApiForm>
        </Modal>
      </div>
      {items.length === 0 ? <EmptyState title="No photos or videos yet">Upload a photo or add a video link to publish it in the gallery.</EmptyState> : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <li key={it.id} className="card overflow-hidden">
              {it.type === "photo"
                ? <img src={it.url} alt={it.caption} loading="lazy" className="aspect-4/3 w-full object-cover" />
                : <iframe title={it.caption} src={videoEmbedUrl(it.url) ?? ""} loading="lazy" className="aspect-4/3 w-full bg-ink" allowFullScreen />}
              <div className="p-4">
                <p className="font-medium">{it.caption} {!it.isPublished && <StatusBadge status="hidden" />}</p>
                <p className="text-sm text-muted">{it.event?.title ?? (it.activity && initiativeName(it.activity.title)) ?? "General"}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Modal trigger="Edit" title="Edit caption">
                    <ApiForm action={`/api/gallery/${it.id}`} method="PATCH" submitLabel="Save"><Field label="Caption" name="caption" required minLength={3} maxLength={200} defaultValue={it.caption} /></ApiForm>
                  </Modal>
                  <ActionButton url={`/api/gallery/${it.id}`} body={{ isPublished: !it.isPublished }}>{it.isPublished ? "Hide" : "Show"}</ActionButton>
                  <ActionButton url={`/api/gallery/${it.id}`} method="DELETE" variant="danger" confirm={{ title: "Delete this item?", text: "It will be removed from the gallery for good.", label: "Delete" }}>Delete</ActionButton>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
