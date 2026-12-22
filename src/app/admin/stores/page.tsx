import { Search, Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { StatusButton } from "@/components/admin/status-button";
import { PageHeader, StoreStatusBadge, SubscriptionBadge } from "@/components/dashboard/parts";
import { FilterForm } from "@/components/shared/filter-form";
import { StoreLogo } from "@/components/shared/images";
import { Pagination } from "@/components/shared/pagination";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Card, EmptyState } from "@/components/ui/misc";
import { requireAdmin } from "@/lib/auth";
import { STORE_TYPE_LABEL, STORE_TYPES, SUBSCRIPTION_LABEL, SUBSCRIPTION_STATUSES } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { getLocationTree } from "@/lib/queries/locations";
import { likePattern, one, oneOf, pageOf, uuidOf } from "@/lib/search-params";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Stores" };
const PAGE_SIZE = 15;

export default async function StoresPage({ searchParams }: PageProps<"/admin/stores">) {
  await requireAdmin();
  const params = await searchParams;
  const q = one(params.q), page = pageOf(params.page);
  const status = oneOf(params.status, ["active", "suspended"] as const);
  const type = oneOf(params.type, STORE_TYPES);
  const subscription = oneOf(params.subscription, SUBSCRIPTION_STATUSES);
  const district = uuidOf(params.district);

  const supabase = await createClient();
  let query = supabase.from("stores")
    .select("id, name, slug, logo_path, store_type, status, subscription_status, created_at, area:areas!inner(name, region:regions!inner(district:districts!inner(id, name))), offers(count)", { count: "exact" });
  if (q) query = query.or(`name.ilike.${likePattern(q)},slug.ilike.${likePattern(q)}`);
  if (status) query = query.eq("status", status);
  if (type) query = query.eq("store_type", type);
  if (subscription) query = query.eq("subscription_status", subscription);
  if (district) query = query.eq("area.region.district.id", district);
  const [{ data, count, error }, tree] = await Promise.all([
    query.order("name").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1), getLocationTree(),
  ]);
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  const stores = data ?? [];
  const filtered = Boolean(q || status || type || subscription || district);

  return (
    <>
      <PageHeader title="Stores" description={`${count ?? 0} ${filtered ? "matching" : "registered"}`} />
      <FilterForm label="Filter stores" className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <span className="relative col-span-2 lg:col-span-1"><Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input type="search" name="q" defaultValue={q} placeholder="Search by store name" aria-label="Search by store name" className="pl-10" /></span>
        <Select name="status" defaultValue={status ?? ""} aria-label="Status"><option value="">Any status</option><option value="active">Active</option><option value="suspended">Suspended</option></Select>
        <Select name="type" defaultValue={type ?? ""} aria-label="Store type"><option value="">Any type</option>{STORE_TYPES.map((t) => <option key={t} value={t}>{STORE_TYPE_LABEL[t]}</option>)}</Select>
        <Select name="subscription" defaultValue={subscription ?? ""} aria-label="Subscription"><option value="">Any subscription</option>{SUBSCRIPTION_STATUSES.map((t) => <option key={t} value={t}>{SUBSCRIPTION_LABEL[t]}</option>)}</Select>
        <Select name="district" defaultValue={district ?? ""} aria-label="District"><option value="">Any district</option>{tree.map((s) => <optgroup key={s.id} label={s.name}>{s.districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</optgroup>)}</Select>
      </FilterForm>
      <Card className="overflow-hidden">
        {stores.length === 0 ? (
          <EmptyState icon={Store} title={filtered ? "No stores match" : "No stores yet"} action={filtered ? <Button asChild variant="outline"><Link href="/admin/stores">Clear filters</Link></Button> : undefined}>
            {filtered ? "Try a different name or fewer filters." : "Register the first supermarket to get started."}
          </EmptyState>
        ) : (
          <>
            <table className="hidden w-full text-left text-sm md:table">
              <thead className="border-b border-line bg-cream text-muted"><tr>{["Store", "Area", "Offers", "Subscription", "Status", "Created", ""].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold first:pl-6 last:pr-6">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {stores.map((s) => (
                  <tr key={s.id} className="hover:bg-cream/60">
                    <td className="py-3 pr-4 pl-6"><Link href={`/admin/stores/${s.id}`} className="flex items-center gap-3 font-semibold hover:underline"><StoreLogo path={s.logo_path} name={s.name} /><span>{s.name}<span className="block text-xs font-normal text-muted">{STORE_TYPE_LABEL[s.store_type]}</span></span></Link></td>
                    <td className="px-4">{s.area.name}<span className="block text-xs text-muted">{s.area.region.district.name}</span></td>
                    <td className="px-4 tabular-nums">{s.offers[0]?.count ?? 0}</td>
                    <td className="px-4"><SubscriptionBadge status={s.subscription_status} /></td>
                    <td className="px-4"><StoreStatusBadge status={s.status} /></td>
                    <td className="px-4 whitespace-nowrap text-muted">{formatDate(s.created_at)}</td>
                    <td className="py-3 pr-6 text-right"><StatusButton id={s.id} name={s.name} status={s.status} size="sm" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-line md:hidden">
              {stores.map((s) => (
                <li key={s.id} className="p-4">
                  <Link href={`/admin/stores/${s.id}`} className="flex items-center gap-3"><StoreLogo path={s.logo_path} name={s.name} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{s.name}</span><span className="text-sm text-muted">{s.area.name}, {s.area.region.district.name}</span></span></Link>
                  <div className="mt-3 flex items-center gap-2"><StoreStatusBadge status={s.status} /><SubscriptionBadge status={s.subscription_status} /><span className="ml-auto"><StatusButton id={s.id} name={s.name} status={s.status} size="sm" /></span></div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
      <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} path="/admin/stores" params={{ q, status, type, subscription, district }} />
    </>
  );
}
