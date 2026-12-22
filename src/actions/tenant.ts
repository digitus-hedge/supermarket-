"use server";
import { revalidatePath } from "next/cache";
import { requireTenant } from "@/lib/auth";
import { endOfDay, startOfDay } from "@/lib/format";
import { explain, fail, ok, type Result, SUSPENDED } from "@/lib/result";
import { uuidOf } from "@/lib/search-params";
import { createClient } from "@/lib/supabase/server";
import { type OfferInput, offerSchema, type StoreProfileInput, storeProfileSchema } from "@/lib/validation";

/**
 * Every action here runs with the tenant's own session. The status check gives
 * a clear message; the database policies are what actually enforce the rule.
 * No action accepts a store id: the store always comes from the profile.
 */
const refresh = () => revalidatePath("/", "layout");

function toRow(input: OfferInput) {
  const parsed = offerSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    return { failure: fail(issue.message, String(issue.path[0])) };
  }
  const { starts_on, expires_on, original_price, offer_price, description, badge, ...rest } = parsed.data;
  return {
    row: {
      ...rest, description: description || null, badge: badge || null,
      original_price: Number(original_price), offer_price: Number(offer_price),
      starts_at: startOfDay(starts_on), expires_at: endOfDay(expires_on),
    },
  };
}

export async function createOffer(input: OfferInput): Promise<Result<{ id: string }>> {
  const { store } = await requireTenant();
  if (store.status !== "active") return fail(SUSPENDED);
  const { row, failure } = toRow(input);
  if (failure) return failure;
  const supabase = await createClient();
  // store_id is omitted on purpose: the database fills it in for this user.
  const { data, error } = await supabase.from("offers").insert(row as typeof row & { store_id: string }).select("id").single();
  if (error) return fail(error.code === "42501" ? SUSPENDED : explain(error, "createOffer"));
  refresh();
  return ok({ id: data.id });
}

export async function updateOffer(id: string, input: OfferInput): Promise<Result> {
  const { store } = await requireTenant();
  if (store.status !== "active") return fail(SUSPENDED);
  if (!uuidOf(id)) return fail("Offer not found.");
  const { row, failure } = toRow(input);
  if (failure) return failure;
  const supabase = await createClient();
  const { data: before } = await supabase.from("offers").select("image_path").eq("id", id).maybeSingle();
  const { data, error } = await supabase.from("offers").update(row).eq("id", id).select("id");
  if (error) return fail(explain(error, "updateOffer"));
  if (!data.length) return fail("This offer no longer exists, or you can't change it.");
  if (before?.image_path && before.image_path !== row.image_path) await removeImageIfUnused(before.image_path);
  refresh();
  return ok(undefined);
}

export async function deleteOffer(id: string): Promise<Result> {
  const { store } = await requireTenant();
  if (store.status !== "active") return fail(SUSPENDED);
  if (!uuidOf(id)) return fail("Offer not found.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("offers").delete().eq("id", id).select("image_path");
  if (error) return fail(explain(error, "deleteOffer"));
  if (!data.length) return fail("This offer no longer exists, or you can't delete it.");
  if (data[0]!.image_path) await removeImageIfUnused(data[0]!.image_path);
  refresh();
  return ok(undefined);
}

/** Leaves the file alone when another offer still shows it. */
async function removeImageIfUnused(path: string) {
  const supabase = await createClient();
  const { count, error } = await supabase.from("offers").select("id", { count: "exact", head: true }).eq("image_path", path);
  if (!error && count === 0) await supabase.storage.from("product-images").remove([path]);
}

export async function updateStoreProfile(input: StoreProfileInput, logoPath: string | null): Promise<Result> {
  const { store } = await requireTenant();
  if (store.status !== "active") return fail(SUSPENDED);
  const parsed = storeProfileSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]!.message, String(parsed.error.issues[0]!.path[0]));
  const v = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.from("stores").update({
    description: v.description || null, contact_email: v.contact_email || null,
    contact_phone: v.contact_phone || null, address: v.address || null, logo_path: logoPath,
  }).eq("id", store.id).select("id");
  if (error) return fail(explain(error, "updateStoreProfile"));
  if (!data.length) return fail(SUSPENDED);
  if (store.logo_path && store.logo_path !== logoPath) await supabase.storage.from("store-logos").remove([store.logo_path]);
  refresh();
  return ok(undefined);
}

export async function deletePoster(id: string): Promise<Result> {
  const { store } = await requireTenant();
  if (store.status !== "active") return fail(SUSPENDED);
  if (!uuidOf(id)) return fail("Poster not found.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("posters").delete().eq("id", id).select("file_path");
  if (error) return fail(explain(error, "deletePoster"));
  if (!data.length) return fail("This poster no longer exists.");
  await supabase.storage.from("generated-posters").remove([data[0]!.file_path]);
  refresh();
  return ok(undefined);
}

/**
 * Called immediately before an export. Confirms the store is still active and
 * returns the offers as they are now, so a poster can't go out with old prices.
 */
export async function getPosterOffers(ids: string[]): Promise<Result<{ id: string; updated_at: string }[]>> {
  const { store } = await requireTenant();
  if (store.status !== "active") return fail(SUSPENDED);
  const valid = ids.slice(0, 9).filter(uuidOf);
  const supabase = await createClient();
  const { data, error } = await supabase.from("offers").select("id, updated_at").in("id", valid)
    .eq("store_id", store.id).eq("publication_status", "published").gt("expires_at", new Date().toISOString());
  if (error) return fail(explain(error, "getPosterOffers"));
  return ok(data);
}
