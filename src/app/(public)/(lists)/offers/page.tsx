import { Search, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { TYPE_TITLE } from "@/components/public/chrome";
import { OfferGrid } from "@/components/public/grids";
import { WidenButton } from "@/components/public/location-picker";
import { FilterForm } from "@/components/shared/filter-form";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/misc";
import { OFFER_TYPES, PRODUCT_CATEGORIES, PRODUCT_CATEGORY_LABEL } from "@/lib/constants";
import { formatDate, startOfDay, today } from "@/lib/format";
import { widen } from "@/lib/location";
import { getOffers, getScope, getStores } from "@/lib/queries/public";
import { cn } from "@/lib/utils";
import { one, oneOf, pageOf, uuidOf } from "@/lib/search-params";

export const metadata: Metadata = { title: "Offers", description: "Live supermarket offers near you, filtered by store, category and day." };
const PAGE_SIZE = 24;

// Not the shared Field: it clones its child, and a child sent from a server
// component can still be loading at that point.
function FilterField({ id, label, className, children }: { id: string; label: string; className?: string; children: React.ReactNode }) {
  return <div className={cn("grid min-w-0 grid-cols-1 content-start gap-1.5", className)}><Label htmlFor={id}>{label}</Label>{children}</div>;
}

export default async function OffersPage({ searchParams }: PageProps<"/offers">) {
  const params = await searchParams;
  const { scope } = await getScope(params.area);
  const q = one(params.q), page = pageOf(params.page), store = uuidOf(params.store);
  const type = oneOf(params.type, OFFER_TYPES), category = oneOf(params.category, PRODUCT_CATEGORIES);
  const sort = oneOf(params.sort, ["price", "ending", "newest"] as const);
  const min = today();
  const rawDate = one(params.date);
  const date = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) && !Number.isNaN(Date.parse(rawDate)) && rawDate >= min ? rawDate : undefined;

  const [{ offers, total }, stores] = await Promise.all([
    getOffers({ scope, q, store, type, category, date, sort, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    getStores({ scope }),
  ]);
  const filtered = Boolean(q || store || type || category || date);
  const area = one(params.area);
  const clear = `/offers${area ? `?area=${encodeURIComponent(area)}` : ""}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
      <h1 className="font-display text-4xl leading-[0.98] font-semibold sm:text-5xl">{type ? TYPE_TITLE[type] : category ? PRODUCT_CATEGORY_LABEL[category] : "Offers"}{scope.level !== "all" && <span className="text-muted"> in {scope.name}</span>}</h1>
      <FilterForm label="Filter offers" className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-line bg-white p-4 shadow-card md:grid-cols-3 lg:grid-cols-6">
        {area && <input type="hidden" name="area" value={area} />}
        <FilterField id="filter-q" label="Product" className="col-span-2 md:col-span-1"><SearchInput id="filter-q" defaultValue={q} /></FilterField>
        <FilterField id="filter-type" label="Offer type"><Select id="filter-type" name="type" defaultValue={type ?? ""}><option value="">All types</option>{OFFER_TYPES.map((t) => <option key={t} value={t}>{TYPE_TITLE[t]}</option>)}</Select></FilterField>
        <FilterField id="filter-category" label="Category"><Select id="filter-category" name="category" defaultValue={category ?? ""}><option value="">All categories</option>{PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{PRODUCT_CATEGORY_LABEL[c]}</option>)}</Select></FilterField>
        <FilterField id="filter-store" label="Store"><Select id="filter-store" name="store" defaultValue={store ?? ""}><option value="">All stores</option>{stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></FilterField>
        <FilterField id="filter-date" label="Still on offer on"><Input id="filter-date" type="date" name="date" min={min} defaultValue={date} /></FilterField>
        <FilterField id="filter-sort" label="Sort by" className="col-span-2 md:col-span-1"><Select id="filter-sort" name="sort" defaultValue={sort ?? ""}><option value="">Biggest discount</option><option value="price">Lowest price</option><option value="ending">Ending first</option><option value="newest">Newest</option></Select></FilterField>
      </FilterForm>
      <div className="mt-6 mb-4 flex min-h-9 items-center justify-between gap-4">
        <p aria-live="polite" className="text-muted"><strong className="text-ink">{total}</strong> {total === 1 ? "offer" : "offers"}{date && ` still on offer on ${formatDate(startOfDay(date))}`}</p>
        {filtered && <Button asChild variant="ghost" size="sm"><Link href={clear}>Clear filters</Link></Button>}
      </div>
      {offers.length ? <OfferGrid offers={offers} priority={4} /> : (
        <EmptyState icon={Tag} title={filtered ? "No offers match" : `No live offers in ${scope.name}`} action={<>{filtered && <Button asChild variant="outline"><Link href={clear}>Clear filters</Link></Button>}{scope.level !== "all" && <WidenButton {...widen(scope)} />}</>}>
          {filtered ? "Try a different product, fewer filters or a wider area." : "New offers appear here as soon as stores publish them."}
        </EmptyState>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} path="/offers" params={{ area, q, type, category, store, date, sort }} />
    </div>
  );
}

function SearchInput(props: React.ComponentProps<"input">) {
  return <span className="relative"><Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input {...props} type="search" name="q" placeholder="Search" className="pl-10" /></span>;
}
