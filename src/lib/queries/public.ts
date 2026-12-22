import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import type { OfferCardData } from "@/components/offers/offer-card";
import type { OfferType, ProductCategory, StoreType } from "@/lib/constants";
import type { Database } from "@/lib/database.types";
import { endOfDay, startOfDay } from "@/lib/format";
import { AREA_COOKIE, EVERYWHERE, resolveScope, type Scope } from "@/lib/location";
import { containsPattern, one } from "@/lib/search-params";
import { createPublicClient } from "@/lib/supabase/public";
import { getLocationTree, getSettings } from "./locations";

/**
 * Shopper reads. They go through the public_* views, which hold the visibility
 * rules, and are never cached: a suspension or price change shows on the very
 * next request.
 */
type NonNull<T> = { [K in keyof T]: NonNullable<T[K]> };
type OfferRow = Database["public"]["Views"]["public_offers"]["Row"];
type StoreRow = Database["public"]["Views"]["public_stores"]["Row"];
export type PublicOffer = Omit<NonNull<OfferRow>, "image_path" | "badge" | "description" | "store_logo_path" | "product_category"> &
  Pick<OfferRow, "image_path" | "badge" | "description" | "store_logo_path"> & { product_category: ProductCategory } & OfferCardData;
export type PublicStore = Omit<NonNull<StoreRow>, "logo_path" | "description" | "address" | "contact_email" | "contact_phone"> &
  Pick<StoreRow, "logo_path" | "description" | "address" | "contact_email" | "contact_phone">;

/** URL first, then the shopper's saved choice, then the platform default. */
export const getScope = cache(async (param?: string | string[]) => {
  const [tree, settings, jar] = await Promise.all([getLocationTree(), getSettings(), cookies()]);
  const saved = jar.get(AREA_COOKIE)?.value;
  const scope = resolveScope(tree, one(param)) ?? resolveScope(tree, saved)
    ?? resolveScope(tree, settings.default_area_id && `area.${settings.default_area_id}`) ?? EVERYWHERE;
  return { scope, tree, chosen: Boolean(saved) };
});

export type OfferFilters = {
  scope?: Scope; q?: string; store?: string; type?: OfferType; category?: ProductCategory; date?: string;
  sort?: "discount" | "price" | "ending" | "newest"; limit: number; offset?: number; excludeId?: string;
};

export async function getOffers(f: OfferFilters) {
  let query = createPublicClient().from("public_offers").select("*", { count: "exact" });
  if (f.scope?.id) query = query.eq(`${f.scope.level}_id` as "area_id", f.scope.id);
  if (f.q) query = query.ilike("product_name", containsPattern(f.q));
  if (f.store) query = query.eq("store_id", f.store);
  if (f.type) query = query.eq("offer_type", f.type);
  if (f.category) query = query.eq("product_category", f.category);
  if (f.excludeId) query = query.neq("id", f.excludeId);
  // Narrows live offers to those still running on the chosen day.
  if (f.date) query = query.lte("starts_at", endOfDay(f.date)).gte("expires_at", startOfDay(f.date));
  const [column, ascending] = ({ discount: ["discount_percent", false], price: ["offer_price", true], ending: ["expires_at", true], newest: ["created_at", false] } as const)[f.sort ?? "discount"];
  const { data, count, error } = await query.order(column, { ascending }).order("id").range(f.offset ?? 0, (f.offset ?? 0) + f.limit - 1);
  // Past the last page: an empty page, not a failure.
  if (error?.code === "PGRST103") return { offers: [], total: 0 };
  if (error) throw new Error(`Offers: ${error.message}`);
  return { offers: data as PublicOffer[], total: count ?? 0 };
}

export const getOffer = cache(async (id: string) => {
  const { data, error } = await createPublicClient().from("public_offers").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Offer: ${error.message}`);
  return data as PublicOffer | null;
});

export async function getStores(f: { scope?: Scope; q?: string; type?: StoreType; limit?: number } = {}) {
  let query = createPublicClient().from("public_stores").select("*");
  if (f.scope?.id) query = query.eq(`${f.scope.level}_id` as "area_id", f.scope.id);
  if (f.q) query = query.ilike("name", containsPattern(f.q));
  if (f.type) query = query.eq("store_type", f.type);
  const { data, error } = await query.order("live_offers", { ascending: false }).order("name").limit(f.limit ?? 200);
  if (error) throw new Error(`Stores: ${error.message}`);
  return data as PublicStore[];
}

export const getStore = cache(async (slug: string) => {
  const { data, error } = await createPublicClient().from("public_stores").select("*").eq("slug", slug).maybeSingle();
  if (error) throw new Error(`Store: ${error.message}`);
  return data as PublicStore | null;
});
