"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { createOffer, updateOffer } from "@/actions/tenant";
import { ImageUpload } from "@/components/shared/image-upload";
import { attempt } from "@/components/shared/submit";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Card } from "@/components/ui/misc";
import { OFFER_TYPE_LABEL, OFFER_TYPES, PRODUCT_CATEGORIES, PRODUCT_CATEGORY_LABEL } from "@/lib/constants";
import { discountPercent, endOfDay, formatPrice, toDateInput } from "@/lib/format";
import { type OfferInput, offerSchema } from "@/lib/validation";
import { OfferCard } from "./offer-card";

export function OfferForm({ store, defaults, offerId }: {
  store: { id: string; name: string; area: string; suspended: boolean }; defaults: OfferInput; offerId?: string;
}) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const { register, control, handleSubmit, setValue, setError, formState: { errors, isSubmitting } } =
    useForm<OfferInput>({ resolver: zodResolver(offerSchema), defaultValues: defaults });
  const v = useWatch({ control }) as OfferInput;
  const original = Number(v.original_price) || 0, offer = Number(v.offer_price) || 0;
  const discount = discountPercent(original, offer);

  const submit = handleSubmit(async (values) => {
    const result = offerId ? await attempt(() => updateOffer(offerId, values)) : await attempt(() => createOffer(values));
    if (!result.ok) {
      if (result.field) setError(result.field as keyof OfferInput, { message: result.error }, { shouldFocus: true });
      return;
    }
    toast.success(offerId ? "Offer saved" : values.publication_status === "published" ? "Offer published" : "Draft saved");
    router.push("/supermarket/offers");
    router.refresh();
  });

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_290px]">
      <Card className="p-5 sm:p-7">
        <form onSubmit={submit} noValidate>
          <fieldset disabled={store.suspended} className="grid gap-5">
            <legend className="sr-only">Offer details</legend>
            <ImageUpload bucket="product-images" storeId={store.id} value={v.image_path} disabled={store.suspended} label="Product image"
              onChange={(path) => setValue("image_path", path, { shouldDirty: true })} onBusyChange={setUploading} />
            <Field label="Product name" hint="Include the pack size, like Matta Rice, 5 kg" error={errors.product_name?.message}><Input {...register("product_name")} /></Field>
            <Field label="Description" optional error={errors.description?.message}><Textarea {...register("description")} /></Field>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Offer type" error={errors.offer_type?.message}><Select {...register("offer_type")}><option value="" disabled>Choose a type</option>{OFFER_TYPES.map((t) => <option key={t} value={t}>{OFFER_TYPE_LABEL[t]}</option>)}</Select></Field>
              <Field label="Product category" error={errors.product_category?.message}><Select {...register("product_category")}><option value="" disabled>Choose a category</option>{PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{PRODUCT_CATEGORY_LABEL[c]}</option>)}</Select></Field>
              <Field label="Original price (₹)" error={errors.original_price?.message}><Input inputMode="decimal" autoComplete="off" {...register("original_price")} /></Field>
              <Field label="Offer price (₹)" error={errors.offer_price?.message}><Input inputMode="decimal" autoComplete="off" {...register("offer_price")} /></Field>
            </div>
            <p aria-live="polite" className="flex items-center gap-2 rounded-xl bg-lime-soft px-4 py-3 text-sm font-semibold text-forest">
              <Info className="size-4 shrink-0" aria-hidden />
              {discount > 0 ? `Shoppers save ${formatPrice(Math.round((original - offer) * 100) / 100)}, which is ${discount}% off.` : "The discount is worked out from the two prices."}
            </p>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="First day" hint="Starts at midnight" error={errors.starts_on?.message}><Input type="date" {...register("starts_on")} /></Field>
              <Field label="Last day" hint="Runs until the end of this day" error={errors.expires_on?.message}><Input type="date" {...register("expires_on")} /></Field>
              <Field label="Badge" optional hint="A short label, like Fresh today" error={errors.badge?.message}><Input maxLength={40} {...register("badge")} /></Field>
              <Field label="Visibility" error={errors.publication_status?.message}><Select {...register("publication_status")}><option value="published">Published: shoppers can see it</option><option value="draft">Draft: only your team can see it</option></Select></Field>
            </div>
            <div className="flex flex-wrap gap-3 border-t border-line pt-5">
              <Button type="submit" loading={isSubmitting} disabled={uploading}>{offerId ? "Save changes" : v.publication_status === "draft" ? "Save draft" : "Publish offer"}</Button>
              <Button asChild variant="ghost"><Link href="/supermarket/offers">Cancel</Link></Button>
            </div>
          </fieldset>
        </form>
      </Card>
      <aside className="mx-auto w-full max-w-72 lg:sticky lg:top-24">
        <h2 className="mb-3 text-sm font-semibold text-muted">What shoppers will see</h2>
        <OfferCard preview offer={{
          id: "preview", product_name: v.product_name || "Product name", image_path: v.image_path, product_category: v.product_category || "other",
          original_price: original, offer_price: offer, discount_percent: discount, offer_type: v.offer_type || "DAILY", badge: v.badge || null,
          expires_at: endOfDay(/^\d{4}-\d{2}-\d{2}$/.test(v.expires_on) ? v.expires_on : toDateInput(new Date())), store_name: store.name, area: store.area,
        }} />
      </aside>
    </div>
  );
}
