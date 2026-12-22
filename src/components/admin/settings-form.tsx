"use client";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { saveSettings } from "@/actions/admin";
import { AreaSelect } from "@/components/shared/area-select";
import { attempt } from "@/components/shared/submit";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import type { StateNode } from "@/lib/queries/locations";

export function SettingsForm({ tree, settings }: { tree: StateNode[]; settings: { default_area_id: string | null; expiring_soon_days: number } }) {
  const [area, setArea] = useState(settings.default_area_id ?? "");
  const [days, setDays] = useState(String(settings.expiring_soon_days));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ field?: string; message: string } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setProblem(null);
    const result = await attempt(() => saveSettings({ default_area_id: area, expiring_soon_days: Number(days) }));
    setBusy(false);
    if (result.ok) toast.success("Settings saved");
    else setProblem({ field: result.field, message: result.error });
  }
  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <div><h3 className="font-semibold">Default area</h3><p className="mb-4 text-sm text-muted">Shown to shoppers who haven&apos;t shared or chosen a location.</p>
        <AreaSelect tree={tree} value={area} onChange={setArea} error={problem?.field === "default_area_id" ? problem.message : undefined} /></div>
      <Field label="Count offers as ending soon within (days)" error={problem?.field === "expiring_soon_days" ? problem.message : undefined} className="max-w-xs"><Input type="number" min={1} max={30} value={days} onChange={(e) => setDays(e.target.value)} /></Field>
      <Button type="submit" loading={busy} className="justify-self-start">Save settings</Button>
    </form>
  );
}
