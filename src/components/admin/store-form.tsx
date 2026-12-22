"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { createStore, updateStore } from "@/actions/admin";
import { AreaSelect } from "@/components/shared/area-select";
import { ImageUpload } from "@/components/shared/image-upload";
import { attempt } from "@/components/shared/submit";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { STORE_TYPE_LABEL, STORE_TYPES, SUBSCRIPTION_LABEL, SUBSCRIPTION_STATUSES } from "@/lib/constants";
import type { StateNode } from "@/lib/queries/locations";
import { slugify } from "@/lib/utils";
import { type StoreInput, storeSchema } from "@/lib/validation";

const EMPTY: StoreInput = { name: "", slug: "", description: "", store_type: "supermarket", area_id: "", subscription_status: "trial", contact_email: "", contact_phone: "", address: "" };

export function StoreForm({ tree, store }: { tree: StateNode[]; store?: { id: string; logo_path: string | null; values: StoreInput } }) {
  const router = useRouter();
  const [logo, setLogo] = useState(store?.logo_path ?? null);
  const [uploading, setUploading] = useState(false);
  const { register, control, handleSubmit, setValue, getFieldState, setError, formState } =
    useForm<StoreInput>({ resolver: zodResolver(storeSchema), defaultValues: store?.values ?? EMPTY });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (values) => {
    const result = store
      ? await attempt(() => updateStore(store.id, values, logo))
      : await attempt(() => createStore(values));
    if (!result.ok) {
      if (result.field) setError(result.field as keyof StoreInput, { message: result.error }, { shouldFocus: true });
      return;
    }
    toast.success(store ? "Store details saved" : "Store registered. Add its logo and first login next.");
    if (!store && result.data) router.push(`/admin/stores/${result.data.id}`);
    else router.refresh();
  });

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      {store && <ImageUpload bucket="store-logos" storeId={store.id} value={logo} onChange={setLogo} onBusyChange={setUploading} label="Store logo" />}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Store name" error={errors.name?.message}>
          <Input {...register("name", {
            // Suggest an address until someone edits it by hand. Never change a live one.
            onChange: (e) => { if (!store && !getFieldState("slug").isDirty) setValue("slug", slugify(e.target.value)); },
          })} />
        </Field>
        <Field label="Web address" hint="Shoppers see this in the link: /stores/web-address" error={errors.slug?.message}><Input autoCapitalize="none" {...register("slug", { onChange: () => undefined })} /></Field>
        <Field label="Store type" error={errors.store_type?.message}><Select {...register("store_type")}>{STORE_TYPES.map((t) => <option key={t} value={t}>{STORE_TYPE_LABEL[t]}</option>)}</Select></Field>
        <Field label="Subscription" error={errors.subscription_status?.message}><Select {...register("subscription_status")}>{SUBSCRIPTION_STATUSES.map((t) => <option key={t} value={t}>{SUBSCRIPTION_LABEL[t]}</option>)}</Select></Field>
      </div>
      <Controller control={control} name="area_id" render={({ field }) => <AreaSelect tree={tree} value={field.value} onChange={field.onChange} error={errors.area_id?.message} />} />
      <Field label="Address" optional error={errors.address?.message}><Input autoComplete="off" {...register("address")} /></Field>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Contact email" optional error={errors.contact_email?.message}><Input type="email" autoComplete="off" {...register("contact_email")} /></Field>
        <Field label="Contact phone" optional error={errors.contact_phone?.message}><Input type="tel" autoComplete="off" {...register("contact_phone")} /></Field>
      </div>
      <Field label="Description" optional error={errors.description?.message}><Textarea {...register("description")} /></Field>
      <div className="flex gap-3"><Button type="submit" loading={isSubmitting} disabled={uploading}>{store ? "Save changes" : "Register store"}</Button></div>
    </form>
  );
}
