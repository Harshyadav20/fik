import { randomBytes } from "node:crypto";

export const slugify = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70) || "item";

/** Adds a short random suffix, because event titles repeat. */
export const uniqueSlug = (value: string) => `${slugify(value)}-${randomBytes(3).toString("hex")}`;
