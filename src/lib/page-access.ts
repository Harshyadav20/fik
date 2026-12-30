import "server-only";
import { notFound } from "next/navigation";
import { ApiError } from "./api";
import { getManagedEvent } from "./events";
import type { SessionUser } from "./session";

/** Loads an event for a management page, showing "not found" when it is not theirs to manage. */
export async function managedEventOr404(user: SessionUser, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  try {
    return await getManagedEvent(user, id);
  } catch (err) {
    if (err instanceof ApiError) notFound();
    throw err;
  }
}
