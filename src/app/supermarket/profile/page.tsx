import type { Metadata } from "next";
import { AccountCard } from "@/components/dashboard/account-card";
import { PageHeader, SubscriptionBadge } from "@/components/dashboard/parts";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { Card } from "@/components/ui/misc";
import { requireTenant } from "@/lib/auth";
import { STORE_TYPE_LABEL } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Store profile" };

export default async function ProfilePage() {
  const { store, name, email } = await requireTenant();
  const { data: area } = await (await createClient()).from("areas").select("name, region:regions(name, district:districts(name))").eq("id", store.area_id).single();
  return (
    <>
      <PageHeader title="Store profile" description="What shoppers see on your store page." />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-5 sm:p-7">
          <dl className="mb-6 grid grid-cols-2 gap-4 rounded-xl bg-cream p-4 text-sm sm:grid-cols-4">
            <div><dt className="text-muted">Store</dt><dd className="font-semibold">{store.name}</dd></div>
            <div><dt className="text-muted">Type</dt><dd className="font-semibold">{STORE_TYPE_LABEL[store.store_type]}</dd></div>
            <div><dt className="text-muted">Area</dt><dd className="font-semibold">{area?.name}, {area?.region?.district?.name}</dd></div>
            <div><dt className="mb-0.5 text-muted">Subscription</dt><dd><SubscriptionBadge status={store.subscription_status} /></dd></div>
            <p className="col-span-full text-muted">Ask KadaPulse support to change these details.</p>
          </dl>
          <ProfileForm key={store.updated_at} store={store} />
        </Card>
        <AccountCard name={name} email={email} />
      </div>
    </>
  );
}
