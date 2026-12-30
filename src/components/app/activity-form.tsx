import { ApiForm } from "@/components/forms/api-form";
import { BlocksEditor, Checkbox, CoverImage, Field, Select, TextArea } from "@/components/forms/fields";
import type { Activity } from "@/db/schema";
import { KINDS, KIND_LABELS } from "@/lib/constants";

export function ActivityForm({ activity }: { activity?: Activity }) {
  return (
    <div className="card max-w-3xl p-5 sm:p-7">
      <ApiForm action={activity ? `/api/activities/${activity.id}` : "/api/activities"} method={activity ? "PATCH" : "POST"} submitLabel={activity ? "Save initiative" : "Create initiative"} redirectTo="/admin/activities">
        <Field label="Title" name="title" required minLength={3} maxLength={120} defaultValue={activity?.title} />
        <Select label="Category" name="kind" required options={KINDS.map((k) => ({ value: k, label: KIND_LABELS[k] }))} defaultValue={activity?.kind ?? "other"} hint="Sets the forms and results shown on the public page." />
        <TextArea label="Summary" name="summary" required minLength={10} maxLength={240} rows={2} defaultValue={activity?.summary} />
        <TextArea label="Description" name="description" required minLength={20} maxLength={5000} rows={7} defaultValue={activity?.description} hint="Leave an empty line between paragraphs." />
        <CoverImage label="Cover image" name="imageUrl" defaultValue={activity?.imageUrl} />
        <BlocksEditor label="How it works" name="steps" defaultValue={activity?.steps} />
        <BlocksEditor label="Before you take part" name="guidance" defaultValue={activity?.guidance} />
        <Field label="Position in lists" name="sortOrder" type="number" required min={0} max={1000} defaultValue={activity?.sortOrder ?? 100} hint="Lower numbers come first." />
        <Checkbox label="Show on the website" name="isPublished" defaultChecked={activity?.isPublished ?? true} />
      </ApiForm>
    </div>
  );
}
