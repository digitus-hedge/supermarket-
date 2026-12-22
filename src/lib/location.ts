import type { StateNode } from "@/lib/queries/locations";

/**
 * Where a shopper is browsing. Written as "all" or "<level>.<uuid>", in the
 * kp_area cookie on their device and in shareable ?area= links.
 */
export const AREA_COOKIE = "kp_area";
export const SCOPE_LEVELS = ["state", "district", "region", "area"] as const;
export type ScopeLevel = (typeof SCOPE_LEVELS)[number];
export type Scope = {
  value: string; level: ScopeLevel | "all"; id: string | null; name: string;
  /** Ids from state down to the chosen level, for the selector and breadcrumbs. */
  path: Partial<Record<ScopeLevel, { id: string; name: string }>>;
};

export const EVERYWHERE: Scope = { value: "all", level: "all", id: null, name: "All areas", path: {} };

/** Turns a stored value into a scope, or null if it no longer exists. */
export function resolveScope(tree: StateNode[], value: string | null | undefined): Scope | null {
  if (value === "all") return EVERYWHERE;
  const [level, id] = (value ?? "").split(".");
  if (!id || !SCOPE_LEVELS.includes(level as ScopeLevel)) return null;
  const make = (lvl: ScopeLevel, node: { id: string; name: string }, path: Scope["path"]): Scope | null =>
    lvl === level && node.id === id ? { value: `${lvl}.${id}`, level: lvl, id, name: node.name, path: { ...path, [lvl]: { id, name: node.name } } } : null;
  for (const s of tree) {
    const inState = { state: { id: s.id, name: s.name } };
    const found = make("state", s, {});
    if (found) return found;
    for (const d of s.districts) {
      const inDistrict = { ...inState, district: { id: d.id, name: d.name } };
      const hit = make("district", d, inState);
      if (hit) return hit;
      for (const r of d.regions) {
        const inRegion = { ...inDistrict, region: { id: r.id, name: r.name } };
        const match = make("region", r, inDistrict) ?? r.areas.map((a) => make("area", a, inRegion)).find(Boolean);
        if (match) return match;
      }
    }
  }
  return null;
}

/** The surrounding district, offered when a small area has little to show. */
export function widen(scope: Scope): { value: string; name: string } {
  const district = scope.path.district;
  if (district && scope.level !== "district") return { value: `district.${district.id}`, name: district.name };
  return { value: "all", name: "all areas" };
}
