import { asc } from "drizzle-orm";
import { ActionButton } from "@/components/forms/action-button";
import { ApiForm } from "@/components/forms/api-form";
import { Checkbox, Field } from "@/components/forms/fields";
import { Modal } from "@/components/modal";
import { DataTable, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { db } from "@/db";
import { collectionCentres } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Collection centres" };

function CentreForm({ centre }: { centre?: typeof collectionCentres.$inferSelect }) {
  return (
    <ApiForm action={centre ? `/api/centres/${centre.id}` : "/api/centres"} method={centre ? "PATCH" : "POST"} submitLabel={centre ? "Save centre" : "Add centre"}>
      <Field label="Name" name="name" required minLength={2} maxLength={120} defaultValue={centre?.name} />
      <Field label="Address" name="address" required minLength={5} maxLength={300} defaultValue={centre?.address} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="City" name="city" required minLength={2} maxLength={80} defaultValue={centre?.city} />
        <Field label="Phone" name="phone" type="tel" defaultValue={centre?.phone ?? ""} />
      </div>
      <Field label="Opening hours" name="openingHours" maxLength={120} placeholder="Mon to Sat, 10 am to 6 pm" defaultValue={centre?.openingHours ?? ""} />
      <div className="flex flex-wrap gap-x-8">
        <Checkbox label="Accepts plastic" name="acceptsPlastic" defaultChecked={centre?.acceptsPlastic ?? true} />
        <Checkbox label="Accepts clothes" name="acceptsClothes" defaultChecked={centre?.acceptsClothes ?? true} />
      </div>
    </ApiForm>
  );
}

export default async function CentresPage() {
  await requireAdmin();
  const rows = await db.select().from(collectionCentres).orderBy(asc(collectionCentres.name));
  return (
    <>
      <PageHeader title="Collection centres" description="Drop-off points shown to donors on the clothing and plastic pages." actions={<Modal trigger="Add centre" title="Add a collection centre" variant="primary" size="md"><CentreForm /></Modal>} />
      <DataTable
        caption="Collection centres"
        rows={rows}
        empty={<EmptyState title="No collection centres yet">Add a drop-off point so donors know where to bring clothes and plastic.</EmptyState>}
        columns={[
          { header: "Centre", cell: (c) => <><b>{c.name}</b><p className="text-sm text-muted">{c.address}, {c.city}</p>{c.phone && <p className="text-sm text-muted">{c.phone}</p>}</> },
          { header: "Accepts", cell: (c) => [c.acceptsPlastic && "Plastic", c.acceptsClothes && "Clothes"].filter(Boolean).join(", ") || "Nothing" },
          { header: "Hours", cell: (c) => c.openingHours ?? "–" },
          { header: "Status", cell: (c) => <StatusBadge status={c.isActive ? "active" : "inactive"} label={c.isActive ? "Open" : "Closed"} /> },
          { header: "Actions", cell: (c) => (
            <div className="flex flex-wrap gap-1.5 md:justify-end">
              <Modal trigger="Edit" title={`Edit ${c.name}`}><CentreForm centre={c} /></Modal>
              <ActionButton url={`/api/centres/${c.id}`} body={{ isActive: !c.isActive }}>{c.isActive ? "Close" : "Reopen"}</ActionButton>
            </div>
          ) },
        ]}
      />
    </>
  );
}
