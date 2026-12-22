import { CircleCheck, Clock, PauseCircle, Plus, Store, Tag, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Stats, StoreStatusBadge } from "@/components/dashboard/parts";
import { StoreLogo } from "@/components/shared/images";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState } from "@/components/ui/misc";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatPrice, timeLeft } from "@/lib/format";
import { getSettings } from "@/lib/queries/locations";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin dashboard" };

export default async function AdminDashboard() {
  const admin = await requireAdmin();
  const supabase = await createClient();
  const [stores, offers, recent, ending, settings] = await Promise.all([
    supabase.rpc("store_stats").single(),
    supabase.rpc("offer_stats").single(),
    supabase.from("stores").select("id, name, logo_path, status, created_at, area:areas(name)").order("created_at", { ascending: false }).limit(5),
    supabase.from("public_offers").select("id, product_name, offer_price, expires_at, store_id, store_name").order("expires_at").limit(5),
    getSettings(),
  ]);
  const error = stores.error ?? offers.error ?? recent.error ?? ending.error;
  if (error) throw new Error(error.message);
  const s = stores.data!, o = offers.data!;

  return (
    <>
      <PageHeader title={`Hello, ${admin.name?.split(" ")[0] ?? "there"}`} description="How the platform looks right now." />
      <Stats items={[
        { label: "Stores", value: s.total, href: "/admin/stores", icon: Store },
        { label: "Active", value: s.active, href: "/admin/stores?status=active", icon: CircleCheck },
        { label: "Suspended", value: s.suspended, href: "/admin/stores?status=suspended", icon: PauseCircle, alert: true },
        { label: "Total offers", value: o.total, href: "/admin/stores", icon: Tag },
        { label: "Live offers", value: o.active, href: "/offers?area=all", icon: Zap },
        { label: "Ending soon", value: o.expiring, href: "/offers?area=all&sort=ending", icon: Clock, alert: true },
      ]} />
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Newest stores" action={<Button asChild variant="outline" size="sm"><Link href="/admin/stores">All stores</Link></Button>} />
          {recent.data!.length ? (
            <ul className="mt-3 divide-y divide-line px-2 pb-2">
              {recent.data!.map((store) => (
                <li key={store.id}>
                  <Link href={`/admin/stores/${store.id}`} className="flex items-center gap-3 rounded-xl p-3 hover:bg-cream sm:px-4">
                    <StoreLogo path={store.logo_path} name={store.name} />
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{store.name}</span><span className="text-sm text-muted">{store.area?.name}, joined {formatDate(store.created_at)}</span></span>
                    <StoreStatusBadge status={store.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={Store} title="No stores yet" action={<Button asChild><Link href="/admin/stores/new"><Plus />Register store</Link></Button>}>Register the first supermarket to get started.</EmptyState>}
        </Card>
        <Card>
          <CardHeader title="Next offers to end" description={`"Ending soon" means within ${settings.expiring_soon_days} days`} />
          {ending.data!.length ? (
            <ul className="mt-3 divide-y divide-line px-2 pb-2">
              {ending.data!.map((offer) => (
                <li key={offer.id}>
                  <Link href={`/admin/stores/${offer.store_id}`} className="flex items-center justify-between gap-4 rounded-xl p-3 hover:bg-cream sm:px-4">
                    <span className="min-w-0"><span className="block truncate font-semibold">{offer.product_name}</span><span className="block truncate text-sm text-muted">{offer.store_name}</span></span>
                    <span className="shrink-0 text-right"><span className="block font-bold text-forest">{formatPrice(offer.offer_price!)}</span><span className="text-sm text-muted">{timeLeft(offer.expires_at!)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={Tag} title="No live offers">Offers appear here once stores publish them.</EmptyState>}
        </Card>
      </div>
    </>
  );
}
