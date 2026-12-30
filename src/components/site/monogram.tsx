/** Stands in for a logo, which NGOs do not upload. */
export function Monogram({ name, large = false }: { name: string; large?: boolean }) {
  const initials = name.replace(/^(sample|the)\b[:\s]*/i, "").split(/\s+/).filter((w) => /^\p{L}/u.test(w)).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase();
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-xl bg-ink font-bold tracking-tight text-white ${large ? "size-20 text-3xl" : "size-14 text-xl"}`}>{initials}</span>;
}
