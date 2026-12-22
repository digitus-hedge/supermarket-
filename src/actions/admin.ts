"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { explain, fail, ok, type Result } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { type StoreInput, storeSchema, type StoreUserInput, storeUserSchema } from "@/lib/validation";

const uuid = z.uuid();
const refresh = () => revalidatePath("/", "layout");

function parseStore(input: StoreInput) {
  const parsed = storeSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    return { failure: fail(issue.message, String(issue.path[0])) };
  }
  const v = parsed.data;
  return {
    row: {
      ...v, description: v.description || null, contact_email: v.contact_email || null,
      contact_phone: v.contact_phone || null, address: v.address || null,
    },
  };
}

export async function createStore(input: StoreInput): Promise<Result<{ id: string }>> {
  await requireAdmin();
  const { row, failure } = parseStore(input);
  if (failure) return failure;
  const supabase = await createClient();
  const { data, error } = await supabase.from("stores").insert(row).select("id").single();
  if (error) return error.code === "23505" ? fail("Another store already uses this web address.", "slug") : fail(explain(error, "createStore"));
  refresh();
  return ok({ id: data.id });
}

export async function updateStore(id: string, input: StoreInput, logoPath: string | null): Promise<Result> {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return fail("Store not found.");
  const { row, failure } = parseStore(input);
  if (failure) return failure;
  const supabase = await createClient();
  const { data: before } = await supabase.from("stores").select("logo_path").eq("id", id).maybeSingle();
  const { data, error } = await supabase.from("stores").update({ ...row, logo_path: logoPath }).eq("id", id).select("id");
  if (error) return error.code === "23505" ? fail("Another store already uses this web address.", "slug") : fail(explain(error, "updateStore"));
  if (!data.length) return fail("Store not found.");
  if (before?.logo_path && before.logo_path !== logoPath) await supabase.storage.from("store-logos").remove([before.logo_path]);
  refresh();
  return ok(undefined);
}

export async function setStoreStatus(id: string, status: "active" | "suspended"): Promise<Result> {
  await requireAdmin();
  if (!uuid.safeParse(id).success || !["active", "suspended"].includes(status)) return fail("Store not found.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("stores").update({ status }).eq("id", id).select("id");
  if (error) return fail(explain(error, "setStoreStatus"));
  if (!data.length) return fail("Store not found.");
  refresh();
  return ok(undefined);
}

const NO_SECRET = "Store logins can't be managed yet: SUPABASE_SECRET_KEY isn't set on the server.";

export async function createStoreUser(storeId: string, input: StoreUserInput): Promise<Result> {
  await requireAdmin();
  const parsed = storeUserSchema.safeParse(input);
  if (!uuid.safeParse(storeId).success) return fail("Store not found.");
  if (!parsed.success) return fail(parsed.error.issues[0]!.message, String(parsed.error.issues[0]!.path[0]));
  const service = createServiceClient();
  if (!service) return fail(NO_SECRET);

  const { data, error } = await service.auth.admin.createUser({
    email: parsed.data.email, password: parsed.data.password, email_confirm: true,
    user_metadata: { full_name: parsed.data.full_name },
  });
  if (error) {
    if (error.code === "email_exists") return fail("Someone already signs in with this email.", "email");
    if (error.code === "weak_password") return fail("Choose a stronger password.", "password");
    return fail(explain(error, "createStoreUser"));
  }
  // Linking runs as the administrator, so the database checks their role too.
  const supabase = await createClient();
  const link = await supabase.rpc("assign_store_user", { p_user_id: data.user.id, p_store_id: storeId });
  if (link.error) {
    await service.auth.admin.deleteUser(data.user.id);
    return fail(explain(link.error, "assignStoreUser"));
  }
  refresh();
  return ok(undefined);
}

export async function removeStoreUser(userId: string): Promise<Result> {
  await requireAdmin();
  if (!uuid.safeParse(userId).success) return fail("Login not found.");
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (data?.role !== "tenant") return fail("Login not found.");
  const service = createServiceClient();
  if (!service) return fail(NO_SECRET);
  const { error } = await service.auth.admin.deleteUser(userId);
  if (error) return fail(explain(error, "removeStoreUser"));
  refresh();
  return ok(undefined);
}

// --- Locations -------------------------------------------------------------

const level = z.enum(["states", "districts", "regions", "areas"]);
export type Level = z.infer<typeof level>;
const PARENT = { districts: "state_id", regions: "district_id", areas: "region_id" } as const;
const name = z.string().trim().min(2, "Enter a name").max(80, "Keep the name under 80 characters");
const point = z.object({
  latitude: z.coerce.number("Enter a latitude").min(-90, "Latitude is between -90 and 90").max(90, "Latitude is between -90 and 90"),
  longitude: z.coerce.number("Enter a longitude").min(-180, "Longitude is between -180 and 180").max(180, "Longitude is between -180 and 180"),
});

export async function saveLocation(input: {
  level: Level; id?: string; parentId?: string; name: string; latitude?: string; longitude?: string;
}): Promise<Result> {
  await requireAdmin();
  const lvl = level.safeParse(input.level);
  const nm = name.safeParse(input.name);
  if (!lvl.success) return fail("Unknown location type.");
  if (!nm.success) return fail(nm.error.issues[0]!.message, "name");
  const row: Record<string, unknown> = { name: nm.data };
  if (lvl.data === "areas") {
    if (!input.latitude?.trim() || !input.longitude?.trim()) return fail("Enter the area's latitude and longitude.", "latitude");
    const p = point.safeParse(input);
    if (!p.success) return fail(p.error.issues[0]!.message, String(p.error.issues[0]!.path[0]));
    Object.assign(row, p.data);
  }
  const supabase = await createClient();
  let result;
  if (input.id) {
    if (!uuid.safeParse(input.id).success) return fail("Location not found.");
    result = await supabase.from(lvl.data).update(row as never).eq("id", input.id).select("id");
  } else {
    if (lvl.data !== "states") {
      if (!uuid.safeParse(input.parentId).success) return fail("Choose where this belongs.");
      row[PARENT[lvl.data]] = input.parentId;
    }
    result = await supabase.from(lvl.data).insert(row as never).select("id");
  }
  if (result.error) return result.error.code === "23505" ? fail("That name already exists here.", "name") : fail(explain(result.error, "saveLocation"));
  if (!result.data.length) return fail("Location not found.");
  refresh();
  return ok(undefined);
}

export async function deleteLocation(lvl: Level, id: string): Promise<Result> {
  await requireAdmin();
  if (!level.safeParse(lvl).success || !uuid.safeParse(id).success) return fail("Location not found.");
  const supabase = await createClient();
  const { data, error } = await supabase.from(lvl).delete().eq("id", id).select("id");
  if (error) {
    return error.code === "23503"
      ? fail(lvl === "areas" ? "Stores are still registered in this area. Move them first." : "Remove the locations inside this one first.")
      : fail(explain(error, "deleteLocation"));
  }
  if (!data.length) return fail("Location not found.");
  refresh();
  return ok(undefined);
}

export async function saveSettings(input: { default_area_id: string; expiring_soon_days: number }): Promise<Result> {
  await requireAdmin();
  const parsed = z.object({
    default_area_id: z.uuid("Choose a default area"),
    expiring_soon_days: z.number().int().min(1, "Choose 1 to 30 days").max(30, "Choose 1 to 30 days"),
  }).safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]!.message, String(parsed.error.issues[0]!.path[0]));
  const supabase = await createClient();
  const { data, error } = await supabase.from("app_settings").update(parsed.data).eq("id", true).select("id");
  if (error) return fail(explain(error, "saveSettings"));
  if (!data.length) return fail("The settings couldn't be saved.");
  refresh();
  return ok(undefined);
}
