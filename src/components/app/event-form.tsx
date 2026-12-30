import { ApiForm } from "@/components/forms/api-form";
import { CoverImage, Field, Select, TextArea } from "@/components/forms/fields";
import type { Option } from "@/lib/options";
import type { EventRow } from "@/db/schema";
import { toInputValue } from "@/lib/time";

export function EventForm({ event, activities, coordinators, returnTo }: {
  event?: EventRow; activities: Option[];
  /** Only admins can choose who runs an event. */
  coordinators?: Option[];
  returnTo: string;
}) {
  return (
    <div className="card max-w-3xl p-5 sm:p-7">
      <ApiForm action={event ? `/api/events/${event.id}` : "/api/events"} method={event ? "PATCH" : "POST"} submitLabel={event ? "Save changes" : "Create event"} redirectTo={returnTo}>
        <Field label="Title" name="title" required minLength={3} maxLength={140} defaultValue={event?.title} />
        <Select label="Initiative" name="activityId" required placeholder="Choose an initiative" options={activities} defaultValue={event?.activityId ?? ""} />
        <TextArea label="Description" name="description" required minLength={10} maxLength={5000} rows={6} defaultValue={event?.description} hint="Say what will happen, what to bring and where to meet." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Starts" name="startsAt" type="datetime-local" required defaultValue={event && toInputValue(event.startsAt)} />
          <Field label="Ends" name="endsAt" type="datetime-local" required defaultValue={event && toInputValue(event.endsAt)} />
          <Field label="Venue" name="venue" required maxLength={160} defaultValue={event?.venue} placeholder="Community hall, beach entrance…" />
          <Field label="Capacity" name="capacity" type="number" required min={1} step={1} defaultValue={event?.capacity} hint="Pending and approved registrations both use a place." />
        </div>
        <Field label="Address" name="location" required maxLength={300} defaultValue={event?.location} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Map link" name="mapUrl" type="url" placeholder="https://" defaultValue={event?.mapUrl ?? ""} />
          <Field label="Partner organisation" name="partnerName" maxLength={160} defaultValue={event?.partnerName ?? ""} hint="For blood donation, name the blood bank or hospital." />
        </div>
        <CoverImage label="Cover image" name="imageUrl" defaultValue={event?.imageUrl} />
        {coordinators && <Select label="Coordinator" name="coordinatorId" placeholder="Not assigned" options={coordinators} defaultValue={event?.coordinatorId ?? ""} />}
        {!event && <Select label="Visibility" name="status" required options={[{ value: "draft", label: "Save as draft" }, { value: "published", label: "Publish now" }]} defaultValue="draft" />}
      </ApiForm>
    </div>
  );
}
