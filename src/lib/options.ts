export type Option = { value: string; label: string };
export const toOptions = (values: readonly string[]): Option[] => values.map((v) => ({ value: v, label: v }));
