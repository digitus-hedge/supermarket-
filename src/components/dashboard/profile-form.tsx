"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { updateStoreProfile } from "@/actions/tenant";
import { ImageUpload } from "@/components/shared/image-upload";
import { attempt } from "@/components/shared/submit";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { type StoreProfileInput, storeProfileSchema } from "@/lib/validation";

export function ProfileForm({ store }: { store: { id: string; status: string; logo_path: string | null; description: string | null; contact_email: string | null; contact_phone: string | null; address: string | null } }) {
  const locked = store.status === "suspended";
  const [logo, setLogo] = useState(store.logo_path);
  const [uploading, setUploading] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<StoreProfileInput>({
    resolver: zodResolver(storeProfileSchema),
    defaultValues: { description: store.description ?? "", contact_email: store.contact_email ?? "", contact_phone: store.contact_phone ?? "", address: store.address ?? "" },
  });
  const submit = handleSubmit(async (values) => {
    const result = await attempt(() => updateStoreProfile(values, logo));
    if (result.ok) toast.success("Store profile saved");
    else if (result.field) setError(result.field as keyof StoreProfileInput, { message: result.error });
  });
  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={locked} className="grid gap-5">
        <legend className="sr-only">Store details</legend>
        <ImageUpload bucket="store-logos" storeId={store.id} value={logo} onChange={setLogo} onBusyChange={setUploading} label="Logo" disabled={locked} />
        <Field label="Description" optional error={errors.description?.message}><Textarea {...register("description")} /></Field>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Contact email" optional error={errors.contact_email?.message}><Input type="email" {...register("contact_email")} /></Field>
          <Field label="Contact phone" optional error={errors.contact_phone?.message}><Input type="tel" {...register("contact_phone")} /></Field>
        </div>
        <Field label="Address" optional error={errors.address?.message}><Input {...register("address")} /></Field>
        <Button type="submit" loading={isSubmitting} disabled={uploading || locked} className="justify-self-start">Save profile</Button>
      </fieldset>
    </form>
  );
}
