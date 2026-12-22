import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/dashboard/parts";
import { OfferForm } from "@/components/offers/offer-form";
import { requireTenant } from "@/lib/auth";
import { toDateInput } from "@/lib/format";
import { uuidOf } from "@/lib/search-params";
import { createClient } from "@/lib/supabase/server";
import type { OfferInput } from "@/lib/validation";

export const metadata: Metadata = { title: "Edit offer" };

export default async function EditOfferPage({ params }: PageProps<"/supermarket/offers/[id]/edit">) {
  const { store } = await requireTenant();
  const id = uuidOf((await params).id);
  if (!id) notFound();
  const supabase = await createClient();
  const [{ data: o, error }, area] = await Promise.all([
    supabase.from("offers").select("*").eq("id", id).maybeSingle(),
    supabase.from("areas").select("name").eq("id", store.area_id).single(),
  ]);
  if (error) throw new Error(error.message);
  if (!o) notFound();
  return (
    <>
      <PageHeader title="Edit offer" description={o.product_name} />
      <OfferForm key={o.updated_at} offerId={o.id} store={{ id: store.id, name: store.name, area: area.data?.name ?? "", suspended: store.status === "suspended" }}
        defaults={{
          product_name: o.product_name, description: o.description ?? "", image_path: o.image_path,
          product_category: o.product_category as OfferInput["product_category"], offer_type: o.offer_type,
          original_price: String(o.original_price), offer_price: String(o.offer_price), badge: o.badge ?? "",
          starts_on: toDateInput(o.starts_at), expires_on: toDateInput(o.expires_at), publication_status: o.publication_status,
        }} />
    </>
  );
}
