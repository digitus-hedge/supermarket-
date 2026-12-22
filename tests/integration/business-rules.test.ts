import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anon, createWorld, daysFromNow, must, offerFields, PNG, type World } from "./fixtures";

let w: World;
beforeAll(async () => { w = await createWorld(); });
afterAll(() => w?.destroy());

const visible = async (id: string) =>
  must(await anon().from("public_offers").select("id").eq("id", id)).length === 1;

describe("admin store management", () => {
  it("creates and edits a store", async () => {
    const created = must(await w.admin.client.from("stores").insert({
      name: "Gamma Mart", slug: `gamma-${w.run}`, area_id: w.areaA.id,
    }).select().single());
    w.trackStore(created.id);
    expect(created).toMatchObject({ status: "active", subscription_status: "trial" });
    const edited = must(await w.admin.client.from("stores")
      .update({ name: "Gamma Fresh", subscription_status: "active" }).eq("id", created.id).select().single());
    expect(edited.name).toBe("Gamma Fresh");
  });

  it("rejects duplicate and malformed slugs", async () => {
    const base = { name: "Copy", area_id: w.areaA.id };
    expect((await w.admin.client.from("stores").insert({ ...base, slug: w.storeA.slug })).error?.code).toBe("23505");
    expect((await w.admin.client.from("stores").insert({ ...base, slug: "Bad Slug!" })).error?.code).toBe("23514");
  });

  it("reads every store's offers but cannot rewrite them", async () => {
    const ids = must(await w.admin.client.from("offers").select("id").in("id", [w.offerA.id, w.offerB.id]));
    expect(ids).toHaveLength(2);
    expect(must(await w.admin.client.from("offers").update({ offer_price: 1 }).eq("id", w.offerA.id).select())).toHaveLength(0);
  });

  it("uploads and removes a logo for an existing store only", async () => {
    const logos = w.admin.client.storage.from("store-logos");
    const file = `${w.storeA.id}/logo.png`;
    must(await logos.upload(file, PNG, { contentType: "image/png" }));
    expect((await logos.upload("00000000-0000-4000-8000-000000000000/logo.png", PNG, { contentType: "image/png" })).error).not.toBeNull();
    expect(must(await logos.remove([file]))).toHaveLength(1);
  });

  it("links a login to a store", async () => {
    const user = must(await w.db.auth.admin.createUser({ email: `new-${w.run}@test.example`, password: "long-enough-1", email_confirm: true })).user!;
    w.trackUser(user.id);
    must(await w.admin.client.rpc("assign_store_user", { p_user_id: user.id, p_store_id: w.storeA.id }));
    expect(must(await w.db.from("profiles").select().eq("id", user.id).single()).store_id).toBe(w.storeA.id);
  });
});

describe("offer rules enforced by the database", () => {
  it.each([
    ["zero original price", { original_price: 0, offer_price: 0 }],
    ["zero offer price", { offer_price: 0 }],
    ["negative offer price", { offer_price: -5 }],
    ["offer price above original", { original_price: 100, offer_price: 101 }],
    ["expiry before start", { starts_at: daysFromNow(2), expires_at: daysFromNow(1) }],
    ["blank product name", { product_name: "  " }],
    ["unknown product category", { product_category: "weapons" }],
  ])("rejects %s", async (_, overrides) => {
    const { error } = await w.tenantA.client.from("offers").insert(offerFields(overrides) as never);
    expect(error?.code).toBe("23514");
  });

  it("creates, edits and deletes, computing the discount", async () => {
    const row = must(await w.tenantA.client.from("offers")
      .insert(offerFields({ original_price: 300, offer_price: 200 })).select().single());
    expect(row.discount_percent).toBe(33.33);
    const edited = must(await w.tenantA.client.from("offers").update({ offer_price: 150 }).eq("id", row.id).select().single());
    expect(edited.discount_percent).toBe(50);
    must(await w.tenantA.client.from("offers").delete().eq("id", row.id).select());
    expect(must(await w.db.from("offers").select().eq("id", row.id))).toHaveLength(0);
  });
});

describe("public visibility", () => {
  it.each([
    ["shows a live offer", {}, true],
    ["hides an expired offer", { starts_at: daysFromNow(-5), expires_at: daysFromNow(-1) }, false],
    ["hides an upcoming offer", { starts_at: daysFromNow(1), expires_at: daysFromNow(3) }, false],
    ["hides a draft", { publication_status: "draft" }, false],
  ] as const)("%s", async (_, overrides, expected) => {
    const row = must(await w.tenantA.client.from("offers").insert(offerFields(overrides)).select().single());
    expect(await visible(row.id)).toBe(expected);
    await w.tenantA.client.from("offers").delete().eq("id", row.id);
  });

  it("filters by area", async () => {
    const rows = must(await anon().from("public_offers").select("id").eq("area_id", w.areaA.id));
    expect(rows.map((r) => r.id)).toEqual([w.offerA.id]);
  });

  it("does not expose private store columns", async () => {
    const [store] = must(await anon().from("public_stores").select("*").eq("id", w.storeA.id));
    expect(store).toBeDefined();
    expect(store).not.toHaveProperty("subscription_status");
    expect(store).not.toHaveProperty("status");
  });

  it("resolves coordinates to the nearest served area, or to nothing far away", async () => {
    expect(must(await anon().rpc("nearest_area", { p_lat: w.areaA.latitude + 0.01, p_lng: w.areaA.longitude }))[0]?.id).toBe(w.areaA.id);
    expect(must(await anon().rpc("nearest_area", { p_lat: 60, p_lng: -150 }))).toHaveLength(0);
  });
});

describe("store suspension", () => {
  const setStatus = async (status: "active" | "suspended") =>
    expect(must(await w.admin.client.from("stores").update({ status }).eq("id", w.storeB.id).select())).toHaveLength(1);

  it("hides offers, blocks every tenant write, keeps data, and is reversible", async () => {
    const t = w.tenantB.client;
    const file = `${w.storeB.id}/before.png`;
    must(await t.storage.from("generated-posters").upload(file, PNG, { contentType: "image/png" }));
    expect(await visible(w.offerB.id)).toBe(true);

    await setStatus("suspended");

    // Public site
    expect(await visible(w.offerB.id)).toBe(false);
    expect(must(await anon().from("public_stores").select("id").eq("id", w.storeB.id))).toHaveLength(0);

    // Tenant writes, using a session opened before the suspension
    expect((await t.from("offers").insert(offerFields())).error?.code).toBe("42501");
    expect((await t.from("offers").insert({ ...offerFields(), store_id: w.storeB.id })).error?.code).toBe("42501");
    expect(must(await t.from("offers").update({ offer_price: 1 }).eq("id", w.offerB.id).select())).toHaveLength(0);
    expect(must(await t.from("offers").delete().eq("id", w.offerB.id).select())).toHaveLength(0);
    expect(must(await t.from("stores").update({ description: "x" }).eq("id", w.storeB.id).select())).toHaveLength(0);
    expect((await t.from("stores").update({ status: "active" }).eq("id", w.storeB.id).select()).data ?? []).toHaveLength(0);
    expect((await t.storage.from("generated-posters").upload(`${w.storeB.id}/after.png`, PNG, { contentType: "image/png" })).error).not.toBeNull();
    expect((await t.rpc("create_poster", {
      p_template: "DAILY_FRESH", p_format: "png", p_offer_type: "DAILY", p_headline: "x", p_message: "",
      p_file_path: file, p_offer_ids: [w.offerB.id],
    })).error?.code).toBe("42501");

    // Data is intact and still readable by its owner
    expect(must(await t.from("offers").select().eq("id", w.offerB.id))).toMatchObject([{ offer_price: 150 }]);

    await setStatus("active");
    expect(await visible(w.offerB.id)).toBe(true);
    expect(must(await t.from("offers").update({ badge: "Back" }).eq("id", w.offerB.id).select())).toHaveLength(1);
  });

  it("does not affect the other store", async () => {
    expect(await visible(w.offerA.id)).toBe(true);
  });
});
