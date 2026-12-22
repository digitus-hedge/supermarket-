import { expect, type Page, test } from "@playwright/test";
import { signIn } from "./helpers";

const card = (page: Page, name: string | RegExp) => page.getByRole("main").getByRole("link", { name });

test("homepage works without an account and falls back to the default area", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Showing deals in Kakkanad.")).toBeVisible();
  for (const heading of ["Biggest savings", "Daily deals", "Weekly offers", "Special day offers", "Stores in Ernakulam"]) {
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }
  await page.getByPlaceholder("Try mango, rice or coffee").fill("mango");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/\/offers\?q=mango/);
  await expect(card(page, /Alphonso Mango/)).toBeVisible();
});

test("hides expired, upcoming, draft and suspended-store offers", async ({ page }) => {
  for (const [query, live] of [["Alphonso", 1], ["Red Onion", 0], ["Royal Gala", 0], ["Paneer Block", 0], ["suspended store", 0]] as const) {
    await page.goto(`/offers?area=all&q=${encodeURIComponent(query)}`);
    await expect(page.getByRole("main").getByText(new RegExp(`^${live} offers?$`))).toBeVisible();
  }
  expect((await page.goto("/stores/harbour-mart"))?.status()).toBe(404);
  await page.goto("/stores?area=all");
  await expect(card(page, /GreenMart/)).toBeVisible();
  await expect(card(page, /Harbour Mart/)).toHaveCount(0);
});

test("filters by type, category and store, and keeps them in the URL", async ({ page }) => {
  await page.goto("/offers?area=all");
  await page.getByLabel("Offer type").selectOption("SPECIAL_DAY");
  await expect(page).toHaveURL(/type=SPECIAL_DAY/);
  await expect(card(page, /Handmade Clay Diya/)).toBeVisible();
  await expect(card(page, /Alphonso Mango/)).toHaveCount(0);
  await page.getByLabel("Category", { exact: true }).selectOption("bakery");
  await expect(page).toHaveURL(/category=bakery/);
  await expect(card(page, /Celebration Plum Cake/)).toBeVisible();
  await expect(card(page, /Handmade Clay Diya/)).toHaveCount(0);
  await page.getByRole("link", { name: "Clear filters" }).first().click();
  await expect(card(page, /Country Tomato/)).toBeVisible();
  await page.getByLabel("Store", { exact: true }).selectOption({ label: "Capital Fresh" });
  await expect(page.getByText(/^2 offers$/)).toBeVisible();
});

test("filters by the day an offer is still running", async ({ page }) => {
  await page.goto("/offers?area=all&q=Alphonso");
  const later = new Date(Date.now() + 4 * 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel("Still on offer on").fill(later);
  await expect(page.getByText("No offers match")).toBeVisible();
});

test("applies a filter changed before the page's scripts have loaded", async ({ page }) => {
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  await page.goto("/offers?area=all", { waitUntil: "commit" });
  await page.getByLabel("Offer type").selectOption("WEEKLY");
  await expect(page).toHaveURL(/type=WEEKLY/);
  await expect(page.getByLabel("Offer type")).toHaveValue("WEEKLY");
});

test("changing area filters offers and is remembered", async ({ page }) => {
  await page.goto("/offers");
  await expect(card(page, /Country Tomato/)).toBeVisible();
  await page.getByRole("button", { name: /Your area/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("District").selectOption({ label: "Kozhikode" });
  await dialog.getByLabel("Region").selectOption({ label: "Kozhikode City" });
  await dialog.getByLabel("Area").selectOption({ label: "Mavoor Road" });
  await dialog.getByRole("button", { name: "Show deals in Mavoor Road" }).click();
  await expect(card(page, /Tender Coconut/)).toBeVisible();
  await expect(card(page, /Country Tomato/)).toHaveCount(0);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Your area: Mavoor Road" })).toBeVisible();
  await expect(page.getByText("Showing deals in")).toHaveCount(0);
});

test("an area without offers suggests the wider district", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Your area/ }).click();
  await page.getByRole("dialog").getByLabel("Area").selectOption({ label: "Thrikkakara" });
  await page.getByRole("button", { name: "Show deals in Thrikkakara" }).click();
  await expect(page.getByText("No live offers in Thrikkakara yet")).toBeVisible();
  await page.getByRole("button", { name: "See deals in Ernakulam" }).click();
  await expect(page.getByRole("heading", { name: "Biggest savings" })).toBeVisible();
});

test("uses the shopper's location only when they ask", async ({ browser }) => {
  const context = await browser.newContext({ permissions: ["geolocation"], geolocation: { latitude: 9.966, longitude: 76.243 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Your area: Kakkanad" })).toBeVisible();
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.getByRole("button", { name: "Your area: Fort Kochi" })).toBeVisible();
  await expect(card(page, /Vazhakulam Pineapple/).first()).toBeVisible();
  await context.close();
});

test("keeps working when location is refused", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.getByText(/Choose your area instead/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Biggest savings" })).toBeVisible();
});

test("offer and store pages link together", async ({ page }) => {
  await page.goto("/offers?area=all&q=Alphonso");
  await card(page, /Alphonso Mango/).click();
  await expect(page.getByRole("heading", { level: 1, name: "Alphonso Mango, 1 kg" })).toBeVisible();
  await expect(page.getByText("You save ₹61 (25% off)")).toBeVisible();
  await page.getByRole("link", { name: "Visit store page" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "GreenMart Supermarket" })).toBeVisible();
});

const phonePages = {
  shopper: ["/", "/offers?area=all", "/stores", "/stores/greenmart", "/login"],
  tenant1: ["dashboard", "offers", "offers/new", "posters", "posters/create", "profile"].map((p) => `/supermarket/${p}`),
  admin: ["dashboard", "stores", "stores/new", "areas", "settings"].map((p) => `/admin/${p}`),
};
for (const [who, paths] of Object.entries(phonePages)) {
  test(`no ${who} page scrolls sideways on a phone or logs an error`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
    const page = await context.newPage();
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(`${page.url()}: ${error.message}`));
    if (who !== "shopper") await signIn(page, who as "tenant1" | "admin");
    for (const path of paths) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(360);
    }
    expect(problems).toEqual([]);
    await context.close();
  });
}
