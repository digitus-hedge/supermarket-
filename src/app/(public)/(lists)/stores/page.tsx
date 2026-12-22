import { Search, Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { StoreGrid } from "@/components/public/grids";
import { WidenButton } from "@/components/public/location-picker";
import { FilterForm } from "@/components/shared/filter-form";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/misc";
import { STORE_TYPE_LABEL, STORE_TYPES } from "@/lib/constants";
import { widen } from "@/lib/location";
import { getScope, getStores } from "@/lib/queries/public";
import { one, oneOf } from "@/lib/search-params";

export const metadata: Metadata = { title: "Stores", description: "Supermarkets and hypermarkets publishing live offers on Offerly." };

export default async function StoresPage({ searchParams }: PageProps<"/stores">) {
  const params = await searchParams;
  const { scope } = await getScope(params.area);
  const q = one(params.q), type = oneOf(params.type, STORE_TYPES), area = one(params.area);
  const stores = await getStores({ scope, q, type });
  const wider = widen(scope);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
      <h1 className="font-display text-4xl leading-[0.98] font-semibold sm:text-5xl">Stores{scope.level !== "all" && <span className="text-muted"> in {scope.name}</span>}</h1>
      <FilterForm label="Filter stores" className="my-6 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_220px]">
        {area && <input type="hidden" name="area" value={area} />}
        <span className="relative"><Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input type="search" name="q" defaultValue={q} placeholder="Search by store name" aria-label="Search by store name" className="pl-10" /></span>
        <Select name="type" defaultValue={type ?? ""} aria-label="Store type"><option value="">All store types</option>{STORE_TYPES.map((t) => <option key={t} value={t}>{STORE_TYPE_LABEL[t]}</option>)}</Select>
      </FilterForm>
      {stores.length ? (
        <>
          <StoreGrid stores={stores} />
          {scope.level !== "all" && !q && !type && <div className="mt-10 flex flex-wrap items-center justify-center gap-4 text-muted">Looking further afield? <WidenButton {...wider} noun="stores" /></div>}
        </>
      ) : (
        <EmptyState icon={Store} title={q || type ? "No stores match" : `No stores in ${scope.name} yet`} action={<>{(q || type) && <Button asChild variant="outline"><Link href="/stores">Clear filters</Link></Button>}{scope.level !== "all" && <WidenButton {...wider} noun="stores" />}</>}>Try a wider area to see more stores.</EmptyState>
      )}
    </div>
  );
}
