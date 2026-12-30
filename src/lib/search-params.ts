type Raw = Promise<Record<string, string | string[] | undefined>>;

/** Reads the filters a list page uses. Invalid values are dropped rather than causing an error. */
export async function readFilters<K extends string>(raw: Raw, allowed: Partial<Record<K, readonly string[]>> = {}) {
  const params = await raw;
  const one = (key: string) => (typeof params[key] === "string" && params[key] ? (params[key] as string).slice(0, 100) : undefined);
  const filters = {} as Record<K, string | undefined>;
  for (const key of Object.keys(allowed) as K[]) {
    const value = one(key);
    filters[key] = value && allowed[key]!.includes(value) ? value : undefined;
  }
  const page = Number(one("page"));
  return { ...filters, q: one("q"), page: Number.isInteger(page) && page > 0 && page < 100_000 ? page : 1 };
}
export type PageProps = { searchParams: Raw };
