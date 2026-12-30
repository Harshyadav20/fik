import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActivityForm } from "@/components/app/activity-form";
import { PageHeader } from "@/components/ui";
import { presentInitiative } from "@/lib/initiatives";
import { db } from "@/db";
import { activities } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Edit initiative" };

export default async function EditActivityPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const activity = await db.query.activities.findFirst({ where: eq(activities.id, id) });
  if (!activity) notFound();
  const shown = presentInitiative(activity);
  return <><PageHeader title={`Edit ${shown.title}`} /><ActivityForm activity={shown} /></>;
}
