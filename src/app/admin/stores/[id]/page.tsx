import { ExternalLink, PauseCircle, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusButton } from "@/components/admin/status-button";
import { StoreForm } from "@/components/admin/store-form";
import { StoreTeam } from "@/components/admin/store-team";
import { OfferStateBadge, PageHeader, StoreStatusBadge, SubscriptionBadge } from "@/components/dashboard/parts";
import { StoreLogo } from "@/components/shared/images";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, Notice } from "@/components/ui/misc";
import { requireAdmin } from "@/lib/auth";
import { OFFER_TYPE_LABEL } from "@/lib/constants";
import { formatDate, formatPrice, formatValidity } from "@/lib/format";
import { getLocationTree } from "@/lib/queries/locations";
import { uuidOf } from "@/lib/search-params";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

export const metadata: Metadata = { title: "Store details" };

export default async function StorePage({ params }: PageProps<"/admin/stores/[id]">) {
  await requireAdmin();
  const id = uuidOf((await params).id);
  if (!id) notFound();
  const supabase = await createClient();
  const [store, team, offers, tree] = await Promise.all([
    supabase.from("stores").select("*, area:areas(name, region:regions(name, district:districts(name, state:states(name))))").eq("id", id).maybeSingle(),
    supabase.from("profiles").select("id, full_name, created_at").eq("store_id", id).order("created_at"),
    supabase.from("offers").select("id, product_name, offer_type, offer_price, starts_at, expires_at, publication_status", { count: "exact" }).eq("store_id", id).order("created_at", { ascending: false }).limit(10),
    getLocationTree(),
  ]);
  const error = store.error ?? team.error ?? offers.error;
  if (error) throw new Error(error.message);
  if (!store.data) notFound();
  const s = store.data;
  // Emails live in Supabase Auth, which only the server-side admin API can read.
  const service = createServiceClient();
  const members = await Promise.all(team.data!.map(async (m) => ({
    ...m, email: (await service?.auth.admin.getUserById(m.id))?.data.user?.email ?? null,
  })));
  const suspended = s.status === "suspended";
  const place = [s.area?.name, s.area?.region?.name, s.area?.region?.district?.name, s.area?.region?.district?.state?.name].filter(Boolean).join(", ");

  return (
    <>
      <PageHeader
        title={s.name}
        description={<span className="flex flex-wrap items-center gap-x-3 gap-y-2"><StoreStatusBadge status={s.status} /><SubscriptionBadge status={s.subscription_status} /><span>{place}</span><span>Created {formatDate(s.created_at)}</span></span>}
        action={<div className="flex gap-2">{!suspended && <Button asChild variant="outline"><Link href={`/stores/${s.slug}`}><ExternalLink />Public page</Link></Button>}<StatusButton id={s.id} name={s.name} status={s.status} /></div>}
      />
      {suspended && <div className="mb-6"><Notice tone="red" icon={PauseCircle} title="This store is suspended">Shoppers can&apos;t see it or its offers, and its team can only view their data.</Notice></div>}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3"><StoreLogo path={s.logo_path} name={s.name} /><h2 className="text-lg font-bold">Store details</h2></div>
          <StoreForm key={s.updated_at} tree={tree} store={{ id: s.id, logo_path: s.logo_path, values: {
            name: s.name, slug: s.slug, store_type: s.store_type, area_id: s.area_id, subscription_status: s.subscription_status,
            description: s.description ?? "", contact_email: s.contact_email ?? "", contact_phone: s.contact_phone ?? "", address: s.address ?? "",
          } }} />
        </Card>
        <div className="grid gap-6">
          <StoreTeam storeId={s.id} members={members} />
          <Card>
            <CardHeader title="Recent offers" description={`${offers.count ?? 0} in total`} />
            {offers.data!.length ? (
              <ul className="mt-3 divide-y divide-line px-5 pb-3 sm:px-6">
                {offers.data!.map((o) => (
                  <li key={o.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                    <span className="min-w-0"><span className="block truncate font-semibold">{o.product_name}</span><span className="text-muted">{OFFER_TYPE_LABEL[o.offer_type]}. {formatValidity(o.starts_at, o.expires_at)}</span></span>
                    <span className="grid shrink-0 justify-items-end gap-1"><span className="font-bold">{formatPrice(o.offer_price)}</span><OfferStateBadge offer={o} suspended={suspended} /></span>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon={Tag} title="No offers yet">Offers appear here when the store creates them.</EmptyState>}
          </Card>
        </div>
      </div>
    </>
  );
}
