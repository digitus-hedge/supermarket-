"use client";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { deleteLocation, type Level, saveLocation } from "@/actions/admin";
import { attempt } from "@/components/shared/submit";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/form";
import { Card, EmptyState } from "@/components/ui/misc";
import type { StateNode } from "@/lib/queries/locations";

const NOUN: Record<Level, string> = { states: "state", districts: "district", regions: "region", areas: "area" };
type Editing = { level: Level; id?: string; parentId?: string; parentName?: string; name: string; latitude?: number; longitude?: number };

export function AreaManager({ tree, storeCounts }: { tree: StateNode[]; storeCounts: Record<string, number> }) {
  const [editing, setEditing] = useState<Editing | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ field?: string; message: string } | null>(null);
  const open = (e: Editing) => { setProblem(null); setEditing(e); };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const result = await attempt(() => saveLocation({
      level: editing!.level, id: editing!.id, parentId: editing!.parentId, name: String(form.get("name")),
      latitude: String(form.get("latitude") ?? ""), longitude: String(form.get("longitude") ?? ""),
    }));
    setBusy(false);
    if (!result.ok) return setProblem({ field: result.field, message: result.error });
    toast.success(editing!.id ? "Changes saved" : `${NOUN[editing!.level][0]!.toUpperCase()}${NOUN[editing!.level].slice(1)} added`);
    setEditing(null);
  }

  const actions = (level: Level, item: { id: string; name: string; latitude?: number; longitude?: number }) => (
    <span className="flex shrink-0">
      <Button variant="ghost" size="icon" aria-label={`Edit ${item.name}`} onClick={() => open({ level, ...item })}><Pencil /></Button>
      <ConfirmDialog trigger={<Button variant="dangerGhost" size="icon" aria-label={`Delete ${item.name}`}><Trash2 /></Button>}
        title={`Delete ${item.name}?`} description={`This ${NOUN[level]} will no longer be offered to shoppers or new stores. It can only be deleted when nothing uses it.`} confirmLabel="Delete"
        onConfirm={async () => { if ((await attempt(() => deleteLocation(level, item.id))).ok) toast.success(`${item.name} deleted`); }} />
    </span>
  );
  const add = (level: Level, parent: { id: string; name: string }) => (
    <Button variant="ghost" size="sm" className="text-forest" onClick={() => open({ level, parentId: parent.id, parentName: parent.name, name: "" })}><Plus />Add {NOUN[level]}<span className="sr-only"> in {parent.name}</span></Button>
  );
  const err = (field: string) => (problem?.field === field ? problem.message : undefined);

  return (
    <div className="grid gap-6">
      <Button className="justify-self-start" onClick={() => open({ level: "states", name: "" })}><Plus />Add state</Button>
      {tree.length === 0 && <Card><EmptyState icon={MapPin} title="No locations yet">Add a state first, then its districts, regions and areas.</EmptyState></Card>}
      {tree.map((s) => (
        <Card key={s.id} className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2"><h2 className="mr-auto text-xl font-bold">{s.name}</h2>{add("districts", s)}{actions("states", s)}</div>
          <div className="mt-2 grid gap-5">
            {s.districts.map((d) => (
              <section key={d.id} className="border-t border-line pt-4">
                <div className="flex flex-wrap items-center gap-2"><h3 className="mr-auto font-bold">{d.name} <span className="font-normal text-muted">district</span></h3>{add("regions", d)}{actions("districts", d)}</div>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {d.regions.map((r) => (
                    <div key={r.id} className="rounded-xl bg-cream p-4">
                      <div className="flex items-center gap-1"><h4 className="mr-auto text-sm font-bold">{r.name}</h4>{actions("regions", r)}</div>
                      <ul className="my-1">
                        {r.areas.map((a) => (
                          <li key={a.id} className="flex items-center gap-1 text-sm"><MapPin className="size-3.5 shrink-0 text-forest-soft" aria-hidden /><span className="mr-auto min-w-0 truncate">{a.name}{storeCounts[a.id] ? <span className="text-muted"> · {storeCounts[a.id]} {storeCounts[a.id] === 1 ? "store" : "stores"}</span> : null}</span>{actions("areas", a)}</li>
                        ))}
                      </ul>
                      {add("areas", r)}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </Card>
      ))}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && (
          <DialogContent title={`${editing.id ? "Edit" : "Add"} ${NOUN[editing.level]}`} description={editing.parentName && `In ${editing.parentName}`}>
            <form onSubmit={submit} noValidate className="grid gap-4">
              <Field label="Name" error={err("name")}><Input name="name" defaultValue={editing.name} autoFocus /></Field>
              {editing.level === "areas" && (
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Latitude" hint="Centre of the area" error={err("latitude")}><Input name="latitude" inputMode="decimal" defaultValue={editing.latitude} placeholder="10.0159" /></Field>
                  <Field label="Longitude" error={err("longitude")}><Input name="longitude" inputMode="decimal" defaultValue={editing.longitude} placeholder="76.3419" /></Field>
                </div>
              )}
              <Button type="submit" loading={busy}>{editing.id ? "Save changes" : `Add ${NOUN[editing.level]}`}</Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
