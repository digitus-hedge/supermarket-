"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2, UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { createStoreUser, removeStoreUser } from "@/actions/admin";
import { attempt } from "@/components/shared/submit";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/form";
import { Card, CardHeader } from "@/components/ui/misc";
import { formatDate } from "@/lib/format";
import { type StoreUserInput, storeUserSchema } from "@/lib/validation";

export function StoreTeam({ storeId, members }: { storeId: string; members: { id: string; full_name: string | null; email: string | null; created_at: string }[] }) {
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } =
    useForm<StoreUserInput>({ resolver: zodResolver(storeUserSchema), defaultValues: { full_name: "", email: "", password: "" } });
  const submit = handleSubmit(async (values) => {
    const result = await attempt(() => createStoreUser(storeId, values));
    if (!result.ok) { if (result.field) setError(result.field as keyof StoreUserInput, { message: result.error }); return; }
    toast.success("Login created. Share the email and password with the store.");
    reset(); setOpen(false);
  });

  return (
    <Card className="pb-5">
      <CardHeader title="Store logins" description="People who can manage this store" action={
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
          <DialogTrigger asChild><Button variant="outline" size="sm"><UserPlus />Add login</Button></DialogTrigger>
          <DialogContent title="Add a store login" description="They can sign in straight away and change the password later.">
            <form onSubmit={submit} noValidate className="grid gap-4">
              <Field label="Name" error={errors.full_name?.message}><Input autoComplete="off" {...register("full_name")} /></Field>
              <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="off" {...register("email")} /></Field>
              <Field label="Temporary password" hint="At least 8 characters" error={errors.password?.message}><Input type="text" autoComplete="off" spellCheck={false} {...register("password")} /></Field>
              <Button type="submit" loading={isSubmitting}>Create login</Button>
            </form>
          </DialogContent>
        </Dialog>} />
      {members.length ? (
        <ul className="mt-3 divide-y divide-line px-5 sm:px-6">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="min-w-0"><span className="block font-semibold">{m.full_name ?? "Unnamed"}</span>{m.email && <span className="block truncate">{m.email}</span>}<span className="text-muted">Added {formatDate(m.created_at)}</span></span>
              <ConfirmDialog trigger={<Button variant="dangerGhost" size="icon" aria-label={`Remove login for ${m.full_name ?? "this person"}`}><Trash2 /></Button>}
                title="Remove this login?" description={`${m.full_name ?? "This person"} will no longer be able to sign in. The store's offers and posters stay as they are.`} confirmLabel="Remove login"
                onConfirm={async () => { if ((await attempt(() => removeStoreUser(m.id))).ok) toast.success("Login removed"); }} />
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 px-5 text-sm text-muted sm:px-6">No one can manage this store yet. Add a login to get it started.</p>}
    </Card>
  );
}
