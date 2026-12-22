import { Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/dashboard/parts";
import { PosterBuilder } from "@/components/posters/builder";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/misc";
import { requireTenant } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Create a poster" };

export default async function CreatePosterPage() {
  const { store } = await requireTenant();
  if (store.status !== "active") {
    return <><PageHeader title="Create a poster" /><Card><EmptyState icon={Tag} title="Posters are turned off">You can create posters again once your store is reactivated.</EmptyState></Card></>;
  }
  const now = new Date().toISOString();
  const supabase = await createClient();
  const { data, error } = await supabase.from("offers")
    .select("id, product_name, product_category, original_price, offer_price, discount_percent, starts_at, expires_at, image_path, offer_type, updated_at")
    .eq("publication_status", "published").gt("expires_at", now)
    .order("starts_at").order("discount_percent", { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  return (
    <>
      <PageHeader title="Create a poster" description="Made from your current offers, ready to print or share." />
      {data.length ? (
        <PosterBuilder offers={data.map((o) => ({ ...o, live: Date.parse(o.starts_at) <= Date.parse(now) }))} store={{ id: store.id, slug: store.slug, name: store.name, logo_path: store.logo_path, address: store.address, phone: store.contact_phone }} />
      ) : (
        <Card><EmptyState icon={Tag} title="Publish an offer first" action={<Button asChild><Link href="/supermarket/offers/new">New offer</Link></Button>}>Posters are built from your published offers, so there&apos;s nothing to print yet.</EmptyState></Card>
      )}
    </>
  );
}
