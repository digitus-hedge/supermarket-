"use client";
import { useState } from "react";
import { Field, Select } from "@/components/ui/form";
import type { StateNode } from "@/lib/queries/locations";
import { cn } from "@/lib/utils";

/** State > district > region > area. Reports an area id, or "" while incomplete. */
export function AreaSelect({ tree, value, onChange, error, className }: {
  tree: StateNode[]; value: string; onChange: (areaId: string) => void; error?: string; className?: string;
}) {
  const [path, setPath] = useState(() => {
    for (const s of tree) for (const d of s.districts) for (const r of d.regions)
      if (r.areas.some((a) => a.id === value)) return { state: s.id, district: d.id, region: r.id };
    return { state: tree.length === 1 ? tree[0]!.id : "", district: "", region: "" };
  });
  const districts = tree.find((s) => s.id === path.state)?.districts ?? [];
  const regions = districts.find((d) => d.id === path.district)?.regions ?? [];
  const areas = regions.find((r) => r.id === path.region)?.areas ?? [];
  const step = (next: typeof path) => { setPath(next); onChange(""); };
  const options = (items: { id: string; name: string }[]) => items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>);

  return (
    <div className={cn("grid gap-4 sm:grid-cols-2", className)}>
      <Field label="State"><Select value={path.state} onChange={(e) => step({ state: e.target.value, district: "", region: "" })}><option value="">Choose a state</option>{options(tree)}</Select></Field>
      <Field label="District"><Select value={path.district} disabled={!path.state} onChange={(e) => step({ ...path, district: e.target.value, region: "" })}><option value="">Choose a district</option>{options(districts)}</Select></Field>
      <Field label="Region"><Select value={path.region} disabled={!path.district} onChange={(e) => step({ ...path, region: e.target.value })}><option value="">Choose a region</option>{options(regions)}</Select></Field>
      <Field label="Area" error={error}><Select value={value} disabled={!path.region} onChange={(e) => onChange(e.target.value)}><option value="">Choose an area</option>{options(areas)}</Select></Field>
    </div>
  );
}
