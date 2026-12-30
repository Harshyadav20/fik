import { ActivityForm } from "@/components/app/activity-form";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Add initiative" };

export default async function NewActivityPage() {
  await requireAdmin();
  return <><PageHeader title="Add initiative" /><ActivityForm /></>;
}
