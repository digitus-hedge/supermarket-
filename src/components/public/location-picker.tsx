"use client";
import { ChevronDown, LocateFixed, MapPin, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { findArea } from "@/actions/location";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Select } from "@/components/ui/form";
import { AREA_COOKIE, resolveScope, type Scope, type ScopeLevel } from "@/lib/location";
import type { StateNode } from "@/lib/queries/locations";
import { cn } from "@/lib/utils";

const remember = (value: string) => {
  document.cookie = `${AREA_COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
};

/** Saves the choice on this device and refreshes what's on screen. */
export function useSetArea() {
  const router = useRouter(), pathname = usePathname(), params = useSearchParams();
  const [pending, start] = useTransition();
  return {
    pending,
    setArea(value: string) {
      remember(value);
      const query = new URLSearchParams(params);
      // An old ?area= or page number would override the new choice.
      query.delete("area"); query.delete("page");
      start(() => { router.replace(`${pathname}${query.size ? `?${query}` : ""}`, { scroll: false }); router.refresh(); });
    },
  };
}

function useDetect(onFound: (value: string) => void) {
  const [detecting, setDetecting] = useState(false);
  function detect() {
    if (!("geolocation" in navigator)) return void toast.info("This browser can't share a location. Choose your area instead.");
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const result = await findArea(coords.latitude, coords.longitude);
          if (!result.ok) toast.error(result.error);
          else if (!result.data) toast.info("KadaPulse isn't in your area yet. Choose another area to browse.");
          else { toast.success(`Showing deals near ${result.data.name}`); onFound(result.data.value); }
        } catch { toast.error("We couldn't look up your area just now."); }
        setDetecting(false);
      },
      (error) => {
        setDetecting(false);
        toast.info(error.code === error.PERMISSION_DENIED ? "No problem. Choose your area instead." : "We couldn't find your location. Choose your area instead.");
      },
      { timeout: 10_000, maximumAge: 600_000 },
    );
  }
  return { detect, detecting };
}

export function LocationPicker({ tree, scope: saved, className }: { tree: StateNode[]; scope: Scope; className?: string }) {
  // A shared ?area= link shows that area without replacing the saved one.
  const scope = resolveScope(tree, useSearchParams().get("area")) ?? saved;
  const [open, setOpen] = useState(false);
  const { setArea, pending } = useSetArea();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={cn("inline-flex h-11 min-w-0 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold hover:border-forest/40", pending && "opacity-60", className)}>
        <MapPin className="size-4 shrink-0 text-forest" aria-hidden /><span className="sr-only">Your area: </span><span className="truncate">{scope.name}</span><ChevronDown className="ml-auto size-4 shrink-0 text-muted" aria-hidden />
      </DialogTrigger>
      <DialogContent title="Where do you shop?" description="We'll remember this on your device.">
        <ScopeForm key={scope.value} tree={tree} scope={scope} onPick={(value) => { setOpen(false); setArea(value); }} />
      </DialogContent>
    </Dialog>
  );
}

function ScopeForm({ tree, scope, onPick }: { tree: StateNode[]; scope: Scope; onPick: (value: string) => void }) {
  const { detect, detecting } = useDetect(onPick);
  const [ids, setIds] = useState<Record<ScopeLevel, string>>({
    state: scope.path.state?.id ?? "", district: scope.path.district?.id ?? "", region: scope.path.region?.id ?? "", area: scope.path.area?.id ?? "",
  });
  const districts = tree.find((s) => s.id === ids.state)?.districts ?? [];
  const regions = districts.find((d) => d.id === ids.district)?.regions ?? [];
  const areas = regions.find((r) => r.id === ids.region)?.areas ?? [];
  const deepest = (["area", "region", "district", "state"] as const).find((l) => ids[l]);
  const value = deepest ? `${deepest}.${ids[deepest]}` : "all";
  const name = [...areas, ...regions, ...districts, ...tree].find((n) => deepest && n.id === ids[deepest])?.name;
  const options = (items: { id: string; name: string }[]) => items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>);

  return (
    <div className="grid gap-4">
      <Button variant="outline" onClick={detect} loading={detecting}>{!detecting && <LocateFixed />}Use my current location</Button>
      <div className="flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or choose</div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="State"><Select value={ids.state} onChange={(e) => setIds({ state: e.target.value, district: "", region: "", area: "" })}><option value="">All states</option>{options(tree)}</Select></Field>
        <Field label="District"><Select value={ids.district} disabled={!ids.state} onChange={(e) => setIds({ ...ids, district: e.target.value, region: "", area: "" })}><option value="">All districts</option>{options(districts)}</Select></Field>
        <Field label="Region"><Select value={ids.region} disabled={!ids.district} onChange={(e) => setIds({ ...ids, region: e.target.value, area: "" })}><option value="">All regions</option>{options(regions)}</Select></Field>
        <Field label="Area"><Select value={ids.area} disabled={!ids.region} onChange={(e) => setIds({ ...ids, area: e.target.value })}><option value="">All areas</option>{options(areas)}</Select></Field>
      </div>
      <Button size="lg" onClick={() => onPick(value)}>Show deals {name ? `in ${name}` : "everywhere"}</Button>
    </div>
  );
}

/** First visit only. Nothing asks the browser for a location until the shopper taps the button. */
export function LocationPrompt({ areaName }: { areaName: string }) {
  const [visible, setVisible] = useState(true);
  const { setArea } = useSetArea();
  const { detect, detecting } = useDetect((value) => { setVisible(false); setArea(value); });
  if (!visible) return null;
  return (
    <aside aria-label="Choose your area" className="border-b border-line bg-lime-soft">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-sm sm:px-8">
        <p className="min-w-48 flex-1"><strong>Showing deals in {areaName}.</strong> Share your location to see what&apos;s closest to you.</p>
        <Button size="sm" onClick={detect} loading={detecting}>{!detecting && <LocateFixed />}Use my location</Button>
        <Button size="sm" variant="ghost" onClick={() => { setVisible(false); remember("default"); }}>Not now<X /></Button>
      </div>
    </aside>
  );
}

export function WidenButton({ value, name, noun = "deals" }: { value: string; name: string; noun?: string }) {
  const { setArea, pending } = useSetArea();
  return <Button onClick={() => setArea(value)} loading={pending}>See {noun} in {name}</Button>;
}
