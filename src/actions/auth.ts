"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer, homeFor } from "@/lib/auth";
import { explain, fail, ok, type Result } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

export async function getHomePath() {
  return homeFor(await getViewer());
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function updateName(name: string): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail("Sign in again to continue.");
  const full_name = String(name).trim();
  if (full_name.length < 2 || full_name.length > 120) return fail("Enter your name (2 to 120 characters).", "name");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ full_name }).eq("id", viewer.id);
  if (error) return fail(explain(error, "updateName"));
  revalidatePath("/", "layout");
  return ok(undefined);
}
