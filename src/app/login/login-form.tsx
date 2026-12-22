"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { getHomePath } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { createClient } from "@/lib/supabase/browser";
import { loginSchema } from "@/lib/validation";

export function LoginForm({ next }: { next: string | null }) {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const { register, handleSubmit, trigger, getValues, formState: { errors, isSubmitting } } =
    useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  // Signing in from the browser keeps Supabase's per-address rate limits accurate.
  const submit = handleSubmit(async (values) => {
    setProblem(null);
    try {
      const { error } = await createClient().auth.signInWithPassword(values);
      if (error) {
        return setProblem(
          error.code === "invalid_credentials" ? "That email and password don't match. Check them and try again."
          : error.status === 429 ? "Too many attempts. Wait a few minutes and try again."
          : "We couldn't sign you in just now. Please try again.");
      }
      const home = await getHomePath();
      // Only follow a saved destination inside the portal this person belongs to.
      const portal = home && `/${home.split("/")[1]}/`;
      router.replace(portal && next?.startsWith(portal) ? next : (home ?? "/login"));
      router.refresh();
    } catch {
      setProblem("We couldn't reach the server. Check your connection and try again.");
    }
  });

  async function forgot() {
    if (!(await trigger("email"))) return;
    const { error } = await createClient().auth.resetPasswordForEmail(getValues("email"), {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/update-password`,
    });
    if (error) toast.error("We couldn't send the email just now. Please try again in a few minutes.");
    else toast.success("If that address has an account, a reset link is on its way.");
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" autoFocus {...register("email")} /></Field>
      <Field label="Password" error={errors.password?.message}><Input type="password" autoComplete="current-password" {...register("password")} /></Field>
      {problem && <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger">{problem}</p>}
      <Button type="submit" size="lg" loading={isSubmitting}>Sign in</Button>
      <button type="button" onClick={forgot} className="justify-self-start py-1 text-sm font-semibold text-forest underline underline-offset-4">Forgot your password?</button>
    </form>
  );
}
