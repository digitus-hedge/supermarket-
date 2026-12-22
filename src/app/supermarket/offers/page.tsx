import { Plus, Search, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { OfferStateBadge, PageHeader } from "@/components/dashboard/parts";
import { OfferActions } from "@/components/offers/offer-actions";
import { FilterForm } from "@/components/shared/filter-form";
import { ProductImage } from "@/components/shared/images";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Card, EmptyState } from "@/components/ui/misc";
import { requireTenant } from "@/lib/auth";
import { OFFER_TYPE_LABEL, OFFER_TYPES, PRODUCT_CATEGORIES, PRODUCT_CATEGORY_LABEL } from "@/lib/constants";
import { discountLabel, formatPrice, formatValidity } from "@/lib/format";
import { containsPattern, one, oneOf, pageOf } from "@/lib/search-params";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Offers" };
const PAGE_SIZE = 12;
const STATES = { live: "Live", upcoming: "Upcoming", draft: "Drafts", expired: "Expired" } as const;

export default async function OffersPage({ searchParams }: PageProps<"/supermarket/offers">) {
  const { store } = await requireTenant();
  const params = await searchParams;
  const q = one(params.q), page = pageOf(params.page);
  const type = oneOf(params.type, OFFER_TYPES);
  const category = oneOf(params.category, PRODUCT_CATEGORIES);
  const state = oneOf(params.state, ["live", "upcoming", "draft", "expired"] as const);
  const sort = oneOf(params.sort, ["ending", "discount"] as const);
  const now = new Date().toISOString();
  const suspended = store.status === "suspended";

  const supabase = await createClient();
  let query = supabase.from("offers").select("*", { count: "exact" });
  if (q) query = query.ilike("product_name", containsPattern(q));
  if (type) query = query.eq("offer_type", type);
  if (category) query = query.eq("product_category", category);
  if (state === "expired") query = query.lte("expires_at", now);
  else if (state) query = query.gt("expires_at", now).eq("publication_status", state === "draft" ? "draft" : "published");
  if (state === "live") query = query.lte("starts_at", now);
  if (state === "upcoming") query = query.gt("starts_at", now);
  query = sort === "ending" ? query.order("expires_at") : sort === "discount" ? query.order("discount_percent", { ascending: false }) : query.order("created_at", { ascending: false });
  const [{ data, count, error }, area] = await Promise.all([
    query.order("id").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    supabase.from("areas").select("name").eq("id", store.area_id).single(),
  ]);
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  const offers = data ?? [];
  const filtered = Boolean(q || type || state || category);
  const card = (o: (typeof offers)[number]) => ({ ...o, store_name: store.name, area: area.data?.name ?? "" });

  return (
    <>
      <PageHeader title="Offers" description={`${count ?? 0} ${filtered ? "matching" : "in total"}`} />
      <FilterForm label="Filter offers" className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <span className="relative col-span-2 lg:col-span-1"><Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input type="search" name="q" defaultValue={q} placeholder="Search products" aria-label="Search products" className="pl-10" /></span>
        <Select name="type" defaultValue={type ?? ""} aria-label="Offer type"><option value="">Any type</option>{OFFER_TYPES.map((t) => <option key={t} value={t}>{OFFER_TYPE_LABEL[t]}</option>)}</Select>
        <Select name="category" defaultValue={category ?? ""} aria-label="Product category"><option value="">Any category</option>{PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{PRODUCT_CATEGORY_LABEL[c]}</option>)}</Select>
        <Select name="state" defaultValue={state ?? ""} aria-label="Status"><option value="">Any status</option>{Object.entries(STATES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        <Select name="sort" defaultValue={sort ?? ""} aria-label="Sort by"><option value="">Newest first</option><option value="ending">Ending first</option><option value="discount">Biggest discount</option></Select>
      </FilterForm>
      <Card className="overflow-hidden">
        {offers.length === 0 ? (
          <EmptyState icon={Tag} title={filtered ? "No offers match" : "No offers yet"} action={filtered ? <Button asChild variant="outline"><Link href="/supermarket/offers">Clear filters</Link></Button> : !suspended && <Button asChild><Link href="/supermarket/offers/new"><Plus />Create your first offer</Link></Button>}>
            {filtered ? "Try a different name or fewer filters." : "Publish an offer and nearby shoppers will see it straight away."}
          </EmptyState>
        ) : (
          <>
            <table className="hidden w-full text-left text-sm md:table">
              <thead className="border-b border-line bg-cream text-muted"><tr>{["Product", "Type", "Price", "Validity", "Status", ""].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold first:pl-6 last:pr-4">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {offers.map((o) => (
                  <tr key={o.id} className="hover:bg-cream/60">
                    <td className="py-3 pr-4 pl-6"><span className="flex items-center gap-3.5"><span className="relative size-12 shrink-0 overflow-hidden rounded-xl"><ProductImage path={o.image_path} category={o.product_category} alt="" sizes="48px" /></span><span className="font-semibold">{o.product_name}</span></span></td>
                    <td className="px-4 whitespace-nowrap">{OFFER_TYPE_LABEL[o.offer_type]}</td>
                    <td className="px-4 whitespace-nowrap tabular-nums"><span className="font-bold">{formatPrice(o.offer_price)}</span> <s className="text-muted">{formatPrice(o.original_price)}</s><span className="block text-xs text-forest">{discountLabel(o.discount_percent)}</span></td>
                    <td className="px-4 text-muted">{formatValidity(o.starts_at, o.expires_at)}</td>
                    <td className="px-4"><OfferStateBadge offer={o} suspended={suspended} /></td>
                    <td className="py-3 pr-4"><OfferActions offer={card(o)} locked={suspended} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-line md:hidden">
              {offers.map((o) => (
                <li key={o.id} className="flex gap-3.5 p-4">
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-xl"><ProductImage path={o.image_path} category={o.product_category} alt="" sizes="64px" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{o.product_name}</p>
                    <p className="text-sm"><span className="font-bold">{formatPrice(o.offer_price)}</span> <s className="text-muted">{formatPrice(o.original_price)}</s></p>
                    <p className="text-sm text-muted">{OFFER_TYPE_LABEL[o.offer_type]}. {formatValidity(o.starts_at, o.expires_at)}</p>
                    <div className="mt-1 flex items-center justify-between"><OfferStateBadge offer={o} suspended={suspended} /><OfferActions offer={card(o)} locked={suspended} /></div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
      <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} path="/supermarket/offers" params={{ q, type, category, state, sort }} />
    </>
  );
}
