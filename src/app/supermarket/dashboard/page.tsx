import { Clock, History, Image as ImageIcon, Plus, Tag, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { OfferStateBadge, PageHeader, Stats } from "@/components/dashboard/parts";
import { ProductImage, StoreLogo } from "@/components/shared/images";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState } from "@/components/ui/misc";
import { requireTenant } from "@/lib/auth";
import { OFFER_TYPE_LABEL } from "@/lib/constants";
import { formatPrice, formatValidity } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

export default async function TenantDashboard() {
  const { store } = await requireTenant();
  const supabase = await createClient();
  const [stats, recent, area] = await Promise.all([
    supabase.rpc("offer_stats").single(),
    supabase.from("offers").select("id, product_name, image_path, product_category, offer_type, offer_price, starts_at, expires_at, publication_status").order("created_at", { ascending: false }).order("id").limit(6),
    supabase.from("areas").select("name").eq("id", store.area_id).single(),
  ]);
  const error = stats.error ?? recent.error;
  if (error) throw new Error(error.message);
  const s = stats.data!, active = store.status === "active";

  return (
    <>
      <PageHeader
        title={<span className="flex items-center gap-4"><StoreLogo path={store.logo_path} name={store.name} className="size-14 rounded-2xl" />{store.name}</span>}
        description={area.data?.name && `Serving ${area.data.name} and nearby`}
      />
      <Stats items={[
        { label: "Total offers", value: s.total, href: "/supermarket/offers", icon: Tag },
        { label: "Live now", value: s.active, href: "/supermarket/offers?state=live", icon: Zap },
        { label: "Ending soon", value: s.expiring, href: "/supermarket/offers?state=live&sort=ending", icon: Clock, alert: true },
        { label: "Expired", value: s.expired, href: "/supermarket/offers?state=expired", icon: History },
      ]} />
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.7fr_1fr]">
        <Card>
          <CardHeader title="Recently added offers" action={<Button asChild variant="outline" size="sm"><Link href="/supermarket/offers">All offers</Link></Button>} />
          {recent.data!.length ? (
            <ul className="mt-3 divide-y divide-line px-2 pb-2">
              {recent.data!.map((o) => (
                <li key={o.id}>
                  <Link href={active ? `/supermarket/offers/${o.id}/edit` : "/supermarket/offers"} className="flex items-center gap-3.5 rounded-xl p-3 hover:bg-cream sm:px-4">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-xl"><ProductImage path={o.image_path} category={o.product_category} alt="" sizes="48px" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{o.product_name}</span><span className="block truncate text-sm text-muted">{OFFER_TYPE_LABEL[o.offer_type]}. {formatValidity(o.starts_at, o.expires_at)}</span></span>
                    <span className="grid justify-items-end gap-1"><span className="font-bold tabular-nums">{formatPrice(o.offer_price)}</span><OfferStateBadge offer={o} suspended={!active} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={Tag} title="No offers yet" action={active && <Button asChild><Link href="/supermarket/offers/new"><Plus />Create your first offer</Link></Button>}>Publish an offer and nearby shoppers will see it straight away.</EmptyState>}
        </Card>
        <Card className="bg-forest p-6 text-white">
          <h2 className="text-xl font-bold">Turn today&apos;s offers into a poster</h2>
          <p className="mt-2 text-sm leading-relaxed text-white/75">Pick your offers and a design, then download a print-ready A4 poster or an image for WhatsApp.</p>
          <div className="mt-5 grid gap-2.5">
            <Button asChild variant="accent"><Link href="/supermarket/posters/create"><ImageIcon />Create a poster</Link></Button>
            <Button asChild variant="ghost" className="text-white hover:bg-white/10"><Link href="/supermarket/offers/new"><Plus />Add an offer</Link></Button>
          </div>
        </Card>
      </div>
    </>
  );
}
