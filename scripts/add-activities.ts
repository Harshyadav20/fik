import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../src/db/schema";
import { ACTIVITIES } from "./activities";

/** Adds the six programmes. It creates no people, events or figures, and never overwrites edits. */
export async function addActivities(db: NodePgDatabase<typeof schema>): Promise<string> {
  const added = await db
    .insert(schema.activities)
    .values(ACTIVITIES.map((activity, i) => ({ ...activity, sortOrder: (i + 1) * 10 })))
    .onConflictDoNothing({ target: schema.activities.slug })
    .returning({ title: schema.activities.title });
  return added.length ? `Added: ${added.map((a) => a.title).join(", ")}.` : "All six activities already exist.";
}
