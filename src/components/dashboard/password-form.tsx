"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { createClient } from "@/lib/supabase/browser";
import { passwordSchema } from "@/lib/validation";

const schema = z.object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords don't match" });

export function PasswordForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { password: "", confirm: "" } });
  const submit = handleSubmit(async ({ password }) => {
    const { error } = await createClient().auth.updateUser({ password });
    if (error) return void toast.error(error.code === "same_password" ? "Choose a password you aren't already using." : "The password couldn't be changed. Please try again.");
    toast.success("Password changed");
    reset();
    if (redirectTo) router.replace(redirectTo);
  });
  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <Field label="New password" hint="At least 8 characters" error={errors.password?.message}><Input type="password" autoComplete="new-password" {...register("password")} /></Field>
      <Field label="Repeat new password" error={errors.confirm?.message}><Input type="password" autoComplete="new-password" {...register("confirm")} /></Field>
      <Button type="submit" loading={isSubmitting} className="justify-self-start">Change password</Button>
    </form>
  );
}
