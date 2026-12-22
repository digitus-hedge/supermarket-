/**
 * Loads demo locations, stores, offers, images and login accounts.
 *
 *   npm run seed
 *
 * Safe to run again: demo rows have fixed ids and are refreshed in place, and
 * passwords are reset to the configured values. Uses the secret key, so run it
 * from a trusted machine only. Never run it against a database with real users
 * unless you want the demo stores there.
 */
import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import type { Database } from "../src/lib/database.types";
import { DEFAULT_AREA, locations, stores } from "./seed-data";

config({ path: [".env.local", ".env"], quiet: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");
}
const db = createClient<Database>(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

/** Deterministic UUID, so reseeding updates rows instead of duplicating them. */
function id(key: string) {
  const h = createHash("sha256").update(`kadapulse:${key}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function check<T extends { error: { message: string } | null }>(what: string, result: T): T {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result;
}

/** Midnight in India `offset` days from today, as an instant. */
function istDay(offset: number, endOfDay = false) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const t = Date.parse(`${today}T${endOfDay ? "23:59:59" : "00:00:00"}+05:30`);
  return new Date(t + offset * 86_400_000).toISOString();
}

async function upload(bucket: string, target: string, file: string) {
  const body = await readFile(path.join("supabase", "seed-assets", file));
  check(`Upload ${target}`, await db.storage.from(bucket).upload(target, body, { contentType: "image/webp", upsert: true }));
}

async function seedLocations() {
  const areaIds = new Map<string, string>();
  for (const s of locations) {
    const stateId = id(`state:${s.state}`);
    check("State", await db.from("states").upsert({ id: stateId, name: s.state }));
    for (const d of s.districts) {
      const districtId = id(`district:${s.state}/${d.name}`);
      check("District", await db.from("districts").upsert({ id: districtId, state_id: stateId, name: d.name }));
      for (const r of d.regions) {
        const regionId = id(`region:${d.name}/${r.name}`);
        check("Region", await db.from("regions").upsert({ id: regionId, district_id: districtId, name: r.name }));
        for (const [name, latitude, longitude] of r.areas) {
          const areaId = id(`area:${r.name}/${name}`);
          check("Area", await db.from("areas").upsert({ id: areaId, region_id: regionId, name, latitude, longitude }));
          areaIds.set(name, areaId);
        }
      }
    }
  }
  check("Settings", await db.from("app_settings").update({ default_area_id: areaIds.get(DEFAULT_AREA) }).eq("id", true));
  return areaIds;
}

async function seedStores(areaIds: Map<string, string>) {
  let count = 0;
  for (const s of stores) {
    const storeId = id(`store:${s.slug}`);
    const logo = `${storeId}/logo.webp`;
    await upload("store-logos", logo, `logos/${s.slug}.webp`);
    check(`Store ${s.name}`, await db.from("stores").upsert({
      id: storeId, name: s.name, slug: s.slug, description: s.description, store_type: s.type,
      logo_path: logo, contact_email: s.email, contact_phone: s.phone, address: s.address,
      area_id: areaIds.get(s.area)!, subscription_status: s.subscription, status: s.status ?? "active",
    }));

    const images = [...new Set(s.offers.map((o) => o.image))];
    await Promise.all(images.map((i) => upload("product-images", `${storeId}/${i}.webp`, `products/${i}.webp`)));
    check(`Offers for ${s.name}`, await db.from("offers").upsert(s.offers.map((o) => ({
      id: id(`offer:${s.slug}/${o.name}`), store_id: storeId, product_name: o.name, description: o.about,
      image_path: `${storeId}/${o.image}.webp`, product_category: o.category, original_price: o.was,
      offer_price: o.now, offer_type: o.type, badge: o.badge ?? null,
      starts_at: istDay(o.from), expires_at: istDay(o.to, true),
      publication_status: o.draft ? ("draft" as const) : ("published" as const),
    }))));
    count += s.offers.length;
  }
  return count;
}

async function seedAccounts() {
  const accounts = [
    { email: "admin@kadapulse.demo", name: "Asha Menon", env: "SEED_ADMIN_PASSWORD", role: "admin" as const, store: null },
    { email: "tenant1@kadapulse.demo", name: "Ravi Nair", env: "SEED_TENANT1_PASSWORD", role: "tenant" as const, store: "greenmart" },
    { email: "tenant2@kadapulse.demo", name: "Meera Thomas", env: "SEED_TENANT2_PASSWORD", role: "tenant" as const, store: "freshbasket" },
  ];
  const { data } = check("List users", await db.auth.admin.listUsers({ perPage: 1000 }));
  const generated: string[] = [];

  for (const a of accounts) {
    let password = process.env[a.env];
    if (!password) {
      password = randomBytes(12).toString("base64url");
      generated.push(`  ${a.email}  ${password}`);
    }
    const existing = data.users.find((u) => u.email === a.email);
    const attributes = { email: a.email, password, email_confirm: true, user_metadata: { full_name: a.name } };
    const result = existing
      ? await db.auth.admin.updateUserById(existing.id, attributes)
      : await db.auth.admin.createUser(attributes);
    const { data: saved } = check(`Account ${a.email}`, result);
    check(`Profile ${a.email}`, await db.from("profiles").update({
      full_name: a.name, role: a.role, store_id: a.store ? id(`store:${a.store}`) : null,
    }).eq("id", saved.user!.id));
  }
  if (generated.length) {
    console.log("\nGenerated passwords (shown once; set SEED_*_PASSWORD to choose your own):");
    console.log(generated.join("\n"));
  }
}

async function main() {
  const areaIds = await seedLocations();
  const offerCount = await seedStores(areaIds);
  await seedAccounts();
  console.log(`\nSeeded ${areaIds.size} areas, ${stores.length} stores, ${offerCount} offers and 3 demo accounts.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
