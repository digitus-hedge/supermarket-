import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/parts";
import { OfferForm } from "@/components/offers/offer-form";
import { requireTenant } from "@/lib/auth";
import { addDays, today } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { OfferInput } from "@/lib/validation";

export const metadata: Metadata = { title: "New offer" };

export default async function NewOfferPage() {
  const { store } = await requireTenant();
  const area = await (await createClient()).from("areas").select("name").eq("id", store.area_id).single();
  const start = today();
  return (
    <>
      <PageHeader title="New offer" />
      <OfferForm store={{ id: store.id, name: store.name, area: area.data?.name ?? "", suspended: store.status === "suspended" }}
        defaults={{
          product_name: "", description: "", image_path: null, original_price: "", offer_price: "", badge: "",
          // Left blank so the form makes the person choose.
          product_category: "" as OfferInput["product_category"], offer_type: "" as OfferInput["offer_type"],
          starts_on: start, expires_on: addDays(start, 6), publication_status: "published",
        }} />
    </>
  );
}
