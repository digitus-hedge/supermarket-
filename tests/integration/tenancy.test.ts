import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anon, createWorld, daysFromNow, must, offerFields, PNG, service, type World } from "./fixtures";

let w: World;
beforeAll(async () => { w = await createWorld(); });
afterAll(() => w?.destroy());

const poster = (offerIds: string[], file: string) => ({
  p_template: "DAILY_FRESH" as const, p_format: "png" as const, p_offer_type: "DAILY" as const,
  p_headline: "Fresh", p_message: "", p_file_path: file, p_offer_ids: offerIds,
});

describe("authentication", () => {
  it("rejects a wrong password", async () => {
    const { error } = await anon().auth.signInWithPassword({ email: w.tenantA.email, password: "wrong-password" });
    expect(error?.code).toBe("invalid_credentials");
  });

  it("does not allow public sign-up", async () => {
    const { data, error } = await anon().auth.signUp({ email: `x-${w.run}@test.example`, password: "long-enough-1" });
    expect(error).not.toBeNull();
    expect(data.user).toBeNull();
  });

  it("ignores role metadata when an account is created", async () => {
    const created = must(await w.db.auth.admin.createUser({
      email: `meta-${w.run}@test.example`, password: "long-enough-1", email_confirm: true,
      user_metadata: { role: "admin", store_id: w.storeA.id },
    })).user!;
    w.trackUser(created.id);
    const profile = must(await w.db.from("profiles").select().eq("id", created.id).single());
    expect(profile).toMatchObject({ role: "tenant", store_id: null });
  });
});

describe("anonymous visitors", () => {
  it.each(["offers", "stores", "profiles", "posters", "poster_offers"] as const)(
    "cannot read the %s table", async (table) => {
      const { data, error } = await anon().from(table).select("*").limit(1);
      expect(error?.code).toBe("42501");
      expect(data).toBeNull();
    });

  it("cannot write through the public views", async () => {
    const client = anon();
    const { error } = await client.from("public_offers").update({ offer_price: 1 } as never).eq("id", w.offerA.id);
    expect(error).not.toBeNull();
    const del = await client.from("public_stores").delete().eq("id", w.storeA.id);
    expect(del.error).not.toBeNull();
  });

  it("cannot call privileged functions", async () => {
    const client = anon();
    expect((await client.rpc("offer_stats")).error).not.toBeNull();
    expect((await client.rpc("assign_store_user", { p_user_id: w.tenantA.id, p_store_id: w.storeB.id })).error).not.toBeNull();
    expect((await client.rpc("create_poster", poster([w.offerA.id], "x"))).error).not.toBeNull();
  });

  it("cannot upload or list files", async () => {
    const client = anon();
    for (const bucket of ["store-logos", "product-images", "generated-posters"]) {
      const { error } = await client.storage.from(bucket).upload(`${w.storeA.id}/anon.png`, PNG, { contentType: "image/png" });
      expect(error, bucket).not.toBeNull();
      expect((await client.storage.from(bucket).list(w.storeA.id)).data ?? []).toHaveLength(0);
    }
  });
});

describe("tenant isolation: offers", () => {
  it("reads only its own offers", async () => {
    const rows = must(await w.tenantA.client.from("offers").select("id, store_id"));
    expect(rows.map((r) => r.id)).toEqual([w.offerA.id]);
    expect(must(await w.tenantA.client.from("offers").select().eq("id", w.offerB.id))).toHaveLength(0);
  });

  it("cannot edit another store's offer", async () => {
    const rows = must(await w.tenantA.client.from("offers").update({ offer_price: 1 }).eq("id", w.offerB.id).select());
    expect(rows).toHaveLength(0);
    expect(must(await w.db.from("offers").select().eq("id", w.offerB.id).single()).offer_price).toBe(150);
  });

  it("cannot delete another store's offer", async () => {
    await w.tenantA.client.from("offers").delete().eq("id", w.offerB.id);
    expect(must(await w.db.from("offers").select().eq("id", w.offerB.id))).toHaveLength(1);
  });

  it("cannot create an offer for another store", async () => {
    const { error } = await w.tenantA.client.from("offers").insert({ ...offerFields(), store_id: w.storeB.id });
    expect(error?.code).toBe("42501");
  });

  it("cannot move its offer to another store", async () => {
    const { error } = await w.tenantA.client.from("offers").update({ store_id: w.storeB.id }).eq("id", w.offerA.id);
    expect(error?.code).toBe("42501");
  });

  it("gets its own store id when none is sent", async () => {
    const row = must(await w.tenantA.client.from("offers").insert(offerFields()).select().single());
    expect(row.store_id).toBe(w.storeA.id);
    await w.tenantA.client.from("offers").delete().eq("id", row.id);
  });

  it("cannot point an offer image at another store's folder", async () => {
    const { error } = await w.tenantA.client.from("offers")
      .update({ image_path: `${w.storeB.id}/x.png` }).eq("id", w.offerA.id);
    expect(error?.code).toBe("23514");
  });

  it("counts only its own offers in dashboard statistics", async () => {
    expect(must(await w.tenantA.client.rpc("offer_stats"))[0]).toMatchObject({ total: 1, active: 1 });
  });
});

describe("tenant isolation: profiles and stores", () => {
  it("cannot promote itself or change store", async () => {
    for (const change of [{ role: "admin" as const }, { store_id: w.storeB.id }]) {
      const { error } = await w.tenantA.client.from("profiles").update(change).eq("id", w.tenantA.id);
      expect(error?.code).toBe("42501");
    }
    const rpc = await w.tenantA.client.rpc("assign_store_user", { p_user_id: w.tenantA.id, p_store_id: w.storeB.id });
    expect(rpc.error?.code).toBe("42501");
    expect(must(await w.db.from("profiles").select().eq("id", w.tenantA.id).single()))
      .toMatchObject({ role: "tenant", store_id: w.storeA.id });
  });

  it("may change its own display name, not someone else's", async () => {
    must(await w.tenantA.client.from("profiles").update({ full_name: "Ann" }).eq("id", w.tenantA.id).select());
    const other = must(await w.tenantA.client.from("profiles").update({ full_name: "Hacked" }).eq("id", w.tenantB.id).select());
    expect(other).toHaveLength(0);
  });

  it("sees only its own profile and store", async () => {
    expect(must(await w.tenantA.client.from("profiles").select()).map((p) => p.id)).toEqual([w.tenantA.id]);
    expect(must(await w.tenantA.client.from("stores").select()).map((s) => s.id)).toEqual([w.storeA.id]);
  });

  it("may edit contact details but not identity, subscription or status", async () => {
    const mine = w.tenantA.client.from("stores");
    expect(must(await mine.update({ contact_phone: "+91 484 000 111" }).eq("id", w.storeA.id).select())).toHaveLength(1);
    for (const change of [{ name: "Renamed" }, { slug: `z-${w.run}` }, { status: "suspended" as const },
      { subscription_status: "active" as const }, { area_id: w.areaB.id }]) {
      const { error } = await w.tenantA.client.from("stores").update(change).eq("id", w.storeA.id);
      expect(error?.code, JSON.stringify(change)).toBe("42501");
    }
  });

  it("cannot create stores or locations, or change settings", async () => {
    expect((await w.tenantA.client.from("stores").insert({ name: "Rogue", slug: `rogue-${w.run}`, area_id: w.areaA.id })).error?.code).toBe("42501");
    expect((await w.tenantA.client.from("states").insert({ name: `Rogue ${w.run}` })).error?.code).toBe("42501");
    expect(must(await w.tenantA.client.from("app_settings").update({ expiring_soon_days: 9 }).eq("id", true).select())).toHaveLength(0);
  });
});

describe("tenant isolation: files and posters", () => {
  it("cannot write into another store's folder in any bucket", async () => {
    for (const bucket of ["store-logos", "product-images", "generated-posters"]) {
      const { error } = await w.tenantA.client.storage.from(bucket)
        .upload(`${w.storeB.id}/evil.png`, PNG, { contentType: "image/png" });
      expect(error, bucket).not.toBeNull();
    }
  });

  it("rejects disallowed file types", async () => {
    const { error } = await w.tenantA.client.storage.from("product-images")
      .upload(`${w.storeA.id}/page.html`, Buffer.from("<script>"), { contentType: "text/html" });
    expect(error).not.toBeNull();
  });

  it("records a poster for its own offers and keeps the file private", async () => {
    const file = `${w.storeB.id}/mine.png`;
    must(await w.tenantB.client.storage.from("generated-posters").upload(file, PNG, { contentType: "image/png" }));
    const id = must(await w.tenantB.client.rpc("create_poster", poster([w.offerB.id], file)));
    expect(must(await w.tenantB.client.from("posters").select().eq("id", id).single()).store_id).toBe(w.storeB.id);

    // Tenant A cannot see the record, download the file or sign a link to it.
    expect(must(await w.tenantA.client.from("posters").select())).toHaveLength(0);
    expect(must(await w.tenantA.client.from("poster_offers").select())).toHaveLength(0);
    expect((await w.tenantA.client.storage.from("generated-posters").download(file)).error).not.toBeNull();
    expect((await w.tenantA.client.storage.from("generated-posters").createSignedUrl(file, 60)).error).not.toBeNull();
    await w.tenantA.client.storage.from("generated-posters").remove([file]);
    expect((await service().storage.from("generated-posters").download(file)).error).toBeNull();
    const publicUrl = anon().storage.from("generated-posters").getPublicUrl(file).data.publicUrl;
    expect((await fetch(publicUrl)).ok).toBe(false);
  });

  it("cannot export another store's offers", async () => {
    const file = `${w.storeA.id}/steal.png`;
    must(await w.tenantA.client.storage.from("generated-posters").upload(file, PNG, { contentType: "image/png" }));
    for (const ids of [[w.offerB.id], [w.offerA.id, w.offerB.id]]) {
      expect((await w.tenantA.client.rpc("create_poster", poster(ids, file))).error?.code).toBe("42501");
    }
  });

  it("cannot print expired or draft offers", async () => {
    const file = `${w.storeA.id}/steal.png`;
    for (const change of [{ starts_at: daysFromNow(-5), expires_at: daysFromNow(-1) }, { publication_status: "draft" as const }]) {
      const row = must(await w.tenantA.client.from("offers").insert(offerFields(change)).select().single());
      expect((await w.tenantA.client.rpc("create_poster", poster([row.id], file))).error?.code).toBe("42501");
      await w.tenantA.client.from("offers").delete().eq("id", row.id);
    }
  });

  it("cannot record an empty poster, a missing file or a direct row", async () => {
    const file = `${w.storeA.id}/steal.png`;
    expect((await w.tenantA.client.rpc("create_poster", poster([], file))).error?.code).toBe("22023");
    expect((await w.tenantA.client.rpc("create_poster", poster([w.offerA.id], `${w.storeA.id}/nope.png`))).error?.code).toBe("42501");
    const direct = await w.tenantA.client.from("posters").insert({
      store_id: w.storeB.id, template: "DAILY_FRESH", format: "png", offer_type: "DAILY", headline: "x", file_path: `${w.storeB.id}/x.png`,
    });
    expect(direct.error?.code).toBe("42501");
  });
});
