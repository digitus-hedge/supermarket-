type Param = string | string[] | undefined;

export const one = (value: Param) => (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 100) || undefined;
export function oneOf<T extends string>(value: Param, allowed: readonly T[]): T | undefined {
  const v = one(value);
  return allowed.includes(v as T) ? (v as T) : undefined;
}
export const pageOf = (value: Param) => Math.min(Math.max(Math.trunc(Number(one(value))) || 1, 1), 10_000);
export const uuidOf = (value: Param) => {
  const v = one(value);
  return v && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v) ? v : undefined;
};

/** A "contains" pattern, quoted so user input can't alter a PostgREST or() filter. */
export const likePattern = (text: string) => `"${containsPattern(text).replace(/["\\]/g, "\\$&")}"`;
export const containsPattern = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;
