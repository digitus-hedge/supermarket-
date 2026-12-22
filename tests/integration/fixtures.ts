import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export type Client = SupabaseClient<Database>;

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;

export const anon = (): Client =>
  createClient<Database>(url(), process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, options);
/** Bypasses RLS. Used to arrange and inspect data, never for the action under test. */
export const service = (): Client =>
  createClient<Database>(url(), process.env.SUPABASE_SECRET_KEY!, options);

export function must<R extends { data: unknown; error: { message: string } | null }>(result: R) {
  if (result.error) throw new Error(result.error.message);
  return result.data as NonNullable<R["data"]>;
}

export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

const DAY = 86_400_000;
export const daysFromNow = (d: number) => new Date(Date.now() + d * DAY).toISOString();

export function offerFields(overrides: Record<string, unknown> = {}) {
  return {
    product_name: "Test Mango 1 kg", product_category: "fruits-vegetables",
    original_price: 200, offer_price: 150, offer_type: "DAILY" as const,
    starts_at: daysFromNow(-1), expires_at: daysFromNow(2),
    publication_status: "published" as const, ...overrides,
  };
}

/** Two stores with one user each, an admin, and one live offer per store. */
export async function createWorld() {
  const db = service();
  const run = randomBytes(4).toString("hex");
  const users: string[] = [];
  const stores: string[] = [];

  async function user(name: string, role: "admin" | "tenant", storeId: string | null) {
    const email = `${name}-${run}@test.example`;
    const password = randomBytes(12).toString("hex");
    const created = must(await db.auth.admin.createUser({ email, password, email_confirm: true })).user!;
    users.push(created.id);
    must(await db.from("profiles").update({ role, store_id: storeId }).eq("id", created.id).select());
    const client = anon();
    must(await client.auth.signInWithPassword({ email, password }));
    return { id: created.id, email, password, client };
  }

  // Random spot in the empty South Pacific, so parallel test files don't collide.
  const latitude = -30 - Math.random() * 20;
  const longitude = -150 + Math.random() * 30;
  const state = must(await db.from("states").insert({ name: `State ${run}` }).select().single());
  const district = must(await db.from("districts").insert({ name: "District", state_id: state.id }).select().single());
  const region = must(await db.from("regions").insert({ name: "Region", district_id: district.id }).select().single());
  const [areaA, areaB] = must(await db.from("areas").insert([
    { name: "Area A", region_id: region.id, latitude, longitude },
    { name: "Area B", region_id: region.id, latitude: latitude - 1, longitude },
  ]).select());

  async function store(name: string, areaId: string) {
    const row = must(await db.from("stores").insert({
      name: `${name} ${run}`, slug: `${name.toLowerCase()}-${run}`, area_id: areaId,
    }).select().single());
    stores.push(row.id);
    return row;
  }
  const storeA = await store("Alpha", areaA!.id);
  const storeB = await store("Beta", areaB!.id);
  const offerA = must(await db.from("offers").insert({ ...offerFields(), store_id: storeA.id }).select().single());
  const offerB = must(await db.from("offers").insert({ ...offerFields(), store_id: storeB.id }).select().single());

  const [admin, tenantA, tenantB] = await Promise.all([
    user("admin", "admin", null), user("a", "tenant", storeA.id), user("b", "tenant", storeB.id),
  ]);

  return {
    db, run, admin, tenantA, tenantB, storeA, storeB, offerA, offerB, areaA: areaA!, areaB: areaB!, region, district,
    trackStore: (id: string) => stores.push(id),
    trackUser: (id: string) => users.push(id),
    async destroy() {
      for (const id of stores) {
        for (const bucket of ["store-logos", "product-images", "generated-posters"]) {
          const { data } = await db.storage.from(bucket).list(id);
          if (data?.length) await db.storage.from(bucket).remove(data.map((f) => `${id}/${f.name}`));
        }
      }
      await db.from("posters").delete().in("store_id", stores);
      await db.from("offers").delete().in("store_id", stores);
      for (const id of users) await db.auth.admin.deleteUser(id);
      await db.from("stores").delete().in("id", stores);
      await db.from("areas").delete().eq("region_id", region.id);
      await db.from("regions").delete().eq("id", region.id);
      await db.from("districts").delete().eq("id", district.id);
      await db.from("states").delete().eq("id", state.id);
    },
  };
}
export type World = Awaited<ReturnType<typeof createWorld>>;
