"use client";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { updateName } from "@/actions/auth";
import { attempt } from "@/components/shared/submit";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Card } from "@/components/ui/misc";
import { PasswordForm } from "./password-form";

export function AccountCard({ name, email }: { name: string | null; email: string }) {
  const [value, setValue] = useState(name ?? "");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    if ((await attempt(() => updateName(value))).ok) toast.success("Name saved");
    setBusy(false);
  }
  return (
    <Card className="p-5 sm:p-7">
      <h2 className="text-lg font-bold">Your account</h2>
      <p className="mb-5 text-sm text-muted">Signed in as {email}</p>
      <form onSubmit={submit} className="mb-7 grid gap-4 border-b border-line pb-7">
        <Field label="Your name"><Input value={value} onChange={(e) => setValue(e.target.value)} autoComplete="name" required minLength={2} maxLength={120} /></Field>
        <Button type="submit" variant="outline" loading={busy} className="justify-self-start">Save name</Button>
      </form>
      <PasswordForm />
    </Card>
  );
}
