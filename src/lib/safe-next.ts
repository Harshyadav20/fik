/** Accepts only paths on this site, without encoded separators or path-normalisation tricks. */
export function safeNext(value: string | string[] | undefined): string | undefined {
  if (typeof value !== "string" || !/^\/(?![/\\])[\w\-./?=&%]*$/.test(value) || value.length > 2048) return undefined;
  const path = value.split("?")[0];
  if (/%/.test(path) || path.split("/").some(p => p === "." || p === "..")) return undefined;
  return value;
}
