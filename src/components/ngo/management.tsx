import { ActionButton } from "@/components/forms/action-button";
import { ApiForm } from "@/components/forms/api-form";
import { Checkbox, Field, PhotoInput, RadioCards, Select, TextArea } from "@/components/forms/fields";
import { Modal } from "@/components/modal";
import { toInputValue } from "@/lib/time";
import type { Ngo, Programme } from "@/lib/ngo";
import { CampaignFields } from "./campaign-fields";

export function NgoForm({ ngo }: { ngo?: Ngo }) {
  return (
    <ApiForm action={ngo ? `/api/ngos/${ngo.id}` : "/api/ngos"} method={ngo ? "PATCH" : "POST"} submitLabel={ngo ? "Save organisation" : "Add organisation"}>
      <Field label="Organisation name" name="name" required minLength={2} maxLength={120} defaultValue={ngo?.name} />
      <Field label="City" name="city" required defaultValue={ngo?.city} />
      <TextArea label="What they do" name="summary" required minLength={10} maxLength={2000} hint="Shown on their public profile." defaultValue={ngo?.summary} />
      <Field label="Website" name="website" type="url" placeholder="https://" defaultValue={ngo?.website ?? ""} />
      {!ngo && (
        <>
          <RadioCards legend="Approval" name="status" defaultValue="active" options={[{ value: "active", label: "Approve now", hint: "Listed publicly straight away." }, { value: "pending", label: "Approve later", hint: "Private until you approve it." }]} />
          <Field label="First manager's email" name="managerEmail" type="email" hint="Any exact address. If it has no account yet, you get a private setup link to pass on." />
        </>
      )}
    </ApiForm>
  );
}

export function ProgrammeForm({ ngoId, programme }: { ngoId: string; programme?: Programme }) {
  const statuses = programme?.status === "cancelled" ? [{ value: "cancelled", label: "Cancelled" }]
    : programme && programme.status !== "draft" ? [{ value: "published", label: "Published" }, { value: "completed", label: "Completed" }, { value: "cancelled", label: "Cancelled" }]
    : [{ value: "draft", label: "Save as a private draft" }, { value: "published", label: "Publish now" }];
  return (
    <ApiForm action={programme ? `/api/ngo-programmes/${programme.id}` : "/api/ngo-programmes"} method={programme ? "PATCH" : "POST"} extra={programme ? undefined : { ngoId }} submitLabel={programme ? "Save changes" : "Save campaign"}>
      <CampaignFields kind={programme?.kind} accepts={programme?.accepts}>
        <Field label="Title" name="title" required minLength={3} maxLength={120} defaultValue={programme?.title} />
        <TextArea label="Description" name="description" required minLength={10} maxLength={3000} rows={5} hint="Explain what will happen, who it helps and who can take part." defaultValue={programme?.description} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Starts (India time)" name="startsAt" type="datetime-local" required defaultValue={programme ? toInputValue(programme.startsAt) : undefined} />
          <Field label="Ends (India time)" name="endsAt" type="datetime-local" required defaultValue={programme ? toInputValue(programme.endsAt) : undefined} />
          <Field label="Venue" name="venue" required defaultValue={programme?.venue} />
          <Field label="City" name="city" required defaultValue={programme?.city} />
        </div>
        <Field label="Full address" name="address" required defaultValue={programme?.address} />
        <Field label="Map link" name="mapUrl" type="url" placeholder="https://maps.google.com/" defaultValue={programme?.mapUrl ?? ""} />
      </CampaignFields>
      <Select label="Status" name="status" required options={statuses} defaultValue={programme?.status ?? "draft"} />
    </ApiForm>
  );
}

export function LiveUpdateForm({programmeId}: {programmeId:string}) {
  return <ApiForm action={`/api/ngo-programmes/${programmeId}/updates`} submitLabel="Publish update" multipart reset>
    <TextArea name="text" label="What is happening?" required minLength={3} maxLength={1500} placeholder="Example: The first collection batch has arrived safely."/>
    <PhotoInput label="Photo" name="file" optional/>
    <Checkbox name="consent" label="If uploading a photo, I have permission to publish it and it contains no private details."/>
  </ApiForm>;
}

export function CertificateRequestForm({programmeId}: {programmeId:string}) {
  return <ApiForm action={`/api/ngo-programmes/${programmeId}/certificates`} submitLabel="Request certificate" reset>
    <Field label="Participant's registered email" name="email" type="email" required/>
    <Checkbox name="participated" required label="I confirm this participant took part in this completed campaign."/>
  </ApiForm>;
}

export function StatusControls({programme}: {programme:Programme}) {
  return <div className="flex flex-wrap gap-2">
    <Modal trigger="Edit details" title="Edit campaign" size="lg"><ProgrammeForm ngoId={programme.ngoId} programme={programme}/></Modal>
    {programme.status === "draft" && <ActionButton body={{status:"published"}} url={`/api/ngo-programmes/${programme.id}`} variant="primary">Publish</ActionButton>}
    {programme.status === "published" && programme.endsAt <= new Date() && <ActionButton body={{status:"completed"}} url={`/api/ngo-programmes/${programme.id}`} variant="primary">Mark completed</ActionButton>}
    {programme.status === "published" && <ActionButton url={`/api/ngo-programmes/${programme.id}`} body={{status:"cancelled"}} variant="danger" confirm={{title:"Cancel this campaign?",text:"The public listing will show the cancellation.",label:"Cancel campaign"}}>Cancel</ActionButton>}
  </div>;
}
