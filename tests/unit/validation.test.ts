import { describe, expect, it } from "vitest";
import { imageProblem } from "@/lib/images";
import { resolveScope, widen } from "@/lib/location";
import { gridFor } from "@/lib/posters";
import { containsPattern, likePattern, pageOf, uuidOf } from "@/lib/search-params";
import { safePath, slugify } from "@/lib/utils";
import { offerSchema, storeSchema } from "@/lib/validation";

const offer = {
  product_name: "Matta Rice, 5 kg", description: "", image_path: null, product_category: "staples", original_price: "345", offer_price: "289.50",
  offer_type: "WEEKLY", badge: "", starts_on: "2026-08-15", expires_on: "2026-08-20", publication_status: "published",
};
const problem = (change: object) => {
  const r = offerSchema.safeParse({ ...offer, ...change });
  return r.success ? null : r.error.issues[0]!.path[0];
};

describe("offer validation", () => {
  it("accepts a valid offer, including one that lasts a single day", () => {
    expect(problem({})).toBeNull();
    expect(problem({ expires_on: "2026-08-15" })).toBeNull();
    expect(problem({ offer_price: "345" })).toBeNull();
  });
  it.each([
    ["product_name", { product_name: " " }], ["offer_type", { offer_type: "" }], ["product_category", { product_category: "" }],
    ["original_price", { original_price: "0" }], ["original_price", { original_price: "abc" }], ["offer_price", { offer_price: "0" }],
    ["offer_price", { offer_price: "-4" }], ["offer_price", { offer_price: "346" }], ["offer_price", { offer_price: "1.234" }],
    ["expires_on", { expires_on: "2026-08-14" }],
  ])("reports %s for %j", (field, change) => expect(problem(change)).toBe(field));
});

describe("store validation", () => {
  const store = { name: "GreenMart", slug: "greenmart", store_type: "supermarket", area_id: "3f2c8a34-0c1e-4b5e-9d63-0b8f6d2a1c11", subscription_status: "trial", description: "", contact_email: "", contact_phone: "", address: "" };
  it("accepts optional details left blank", () => expect(storeSchema.safeParse(store).success).toBe(true));
  it.each([{ slug: "Green Mart" }, { slug: "-x" }, { area_id: "" }, { contact_email: "nope" }, { contact_phone: "call me" }])("rejects %j", (c) =>
    expect(storeSchema.safeParse({ ...store, ...c }).success).toBe(false));
});

describe("uploads", () => {
  it("checks type and size", () => {
    expect(imageProblem({ type: "image/png", size: 1000 }, "store-logos")).toBeNull();
    expect(imageProblem({ type: "image/svg+xml", size: 1000 }, "store-logos")).toMatch(/PNG/);
    expect(imageProblem({ type: "image/png", size: 3e6 }, "store-logos")).toMatch(/2 MB/);
    expect(imageProblem({ type: "image/png", size: 0 }, "store-logos")).toMatch(/empty/);
  });
});

describe("untrusted input", () => {
  it("only follows same-site redirects", () => {
    expect(safePath("/admin/stores")).toBe("/admin/stores");
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "", null]) expect(safePath(bad)).toBeNull();
  });
  it("escapes search wildcards and filter syntax", () => {
    expect(containsPattern("50%_off")).toBe("%50\\%\\_off%");
    expect(likePattern('a",status.eq.x')).toBe('"%a\\",status.eq.x%"');
  });
  it("sanitises pages and ids", () => {
    expect([pageOf("0"), pageOf("-3"), pageOf("x"), pageOf("4")]).toEqual([1, 1, 1, 4]);
    expect(uuidOf("1; drop table")).toBeUndefined();
  });
  it("makes slugs", () => expect(slugify("  Café & Fresh, Kochi! ")).toBe("cafe-and-fresh-kochi"));
});

describe("location scope", () => {
  const area = { id: "a1", name: "Kakkanad", latitude: 0, longitude: 0 };
  const tree = [{ id: "s1", name: "Kerala", districts: [{ id: "d1", name: "Ernakulam", regions: [{ id: "r1", name: "Kochi East", areas: [area] }] }] }];
  it("resolves every level and rejects unknown values", () => {
    expect(resolveScope(tree, "area.a1")).toMatchObject({ level: "area", name: "Kakkanad", path: { state: { id: "s1" }, region: { id: "r1" } } });
    expect(resolveScope(tree, "district.d1")?.name).toBe("Ernakulam");
    expect(resolveScope(tree, "all")?.level).toBe("all");
    for (const v of ["area.gone", "planet.s1", "", null]) expect(resolveScope(tree, v)).toBeNull();
  });
  it("widens to the district, then everywhere", () => {
    expect(widen(resolveScope(tree, "area.a1")!).value).toBe("district.d1");
    expect(widen(resolveScope(tree, "district.d1")!).value).toBe("all");
  });
});

describe("poster grid", () => {
  it("always fills complete rows", () => {
    for (let n = 1; n <= 9; n++) {
      const { columns, firstSpan } = gridFor(n, 3);
      expect((n - 1 + firstSpan) % columns, `${n} offers`).toBe(0);
    }
  });
});
