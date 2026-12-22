import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Role = "admin" | "tenant";

/** The signed-in user with their profile and store, or null. */
export const getViewer = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, role, store:stores!profiles_store_id_fkey(*)")
    .eq("id", user.id)
    .single();
  if (error) throw new Error(`Could not load your profile: ${error.message}`);
  return { id: user.id, email: user.email ?? "", name: profile.full_name, role: profile.role, store: profile.store };
});

export type Viewer = NonNullable<Awaited<ReturnType<typeof getViewer>>>;

/** Where a viewer belongs. Null for a store login that has no store yet. */
export function homeFor(viewer: Viewer | null) {
  if (viewer?.role === "admin") return "/admin/dashboard";
  if (viewer?.store) return "/supermarket/dashboard";
  return null;
}

export async function requireAdmin() {
  const viewer = await getViewer();
  if (viewer?.role !== "admin") redirect(homeFor(viewer) ?? "/login");
  return viewer;
}

export async function requireTenant() {
  const viewer = await getViewer();
  if (viewer?.role !== "tenant" || !viewer.store) redirect(homeFor(viewer) ?? "/login");
  return { ...viewer, store: viewer.store };
}
