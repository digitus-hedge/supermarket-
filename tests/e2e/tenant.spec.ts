import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { signIn, unique } from "./helpers";

test("creates, publishes, edits and deletes an offer", async ({ page }) => {
  await signIn(page, "tenant1");
  const name = unique("Rambutan");
  await page.getByRole("link", { name: "New offer" }).click();
  await page.getByLabel("Product image").setInputFiles("supabase/seed-assets/products/grapes.webp");
  await expect(page.getByRole("button", { name: "Remove image" })).toBeVisible();
  await page.getByRole("textbox", { name: "Product name" }).fill(name);
  await page.getByLabel("Offer type").selectOption("DAILY");
  await page.getByLabel("Product category").selectOption("fruits-vegetables");
  await page.getByLabel("Original price (₹)").fill("100");
  await page.getByLabel("Offer price (₹)").fill("120");
  const last = await page.getByLabel("Last day").inputValue();
  await page.getByLabel("Last day").fill("2020-01-01");
  await page.getByRole("button", { name: "Publish offer" }).click();
  await expect(page.getByText("The offer price can't be higher than the original price")).toBeVisible();
  await expect(page.getByText("The last day must be on or after the first day")).toBeVisible();

  await page.getByLabel("Offer price (₹)").fill("80");
  await page.getByLabel("Last day").fill(last);
  await page.getByRole("button", { name: "Publish offer" }).click();
  await expect(page).toHaveURL(/\/supermarket\/offers$/);
  await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText("20% off");

  await page.goto(`/offers?area=all&q=${encodeURIComponent(name)}`);
  await expect(page.getByRole("main").getByRole("link", { name: new RegExp(name) })).toContainText("₹80");

  await page.goto(`/supermarket/offers?q=${encodeURIComponent(name)}`);
  await page.getByRole("link", { name: `Edit ${name}` }).click();
  await page.getByLabel("Offer price (₹)").fill("50");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText("50% off");

  await page.getByRole("button", { name: `Delete ${name}` }).click();
  await page.getByRole("button", { name: "Delete offer" }).click();
  // The open dialog hides the table from role queries, so wait for the result first.
  await expect(page.getByText("Offer deleted")).toBeVisible();
  await expect(page.getByRole("row", { name: new RegExp(name) })).toHaveCount(0);
  await page.goto(`/offers?area=all&q=${encodeURIComponent(name)}`);
  await expect(page.getByText("No offers match")).toBeVisible();
});

test("sees only its own offers", async ({ page }) => {
  await signIn(page, "tenant1");
  await page.goto("/supermarket/offers?q=Seer");
  await expect(page.getByText("No offers match")).toBeVisible();
  // A real offer of the other store, found through the public site.
  await page.goto("/offers?area=all&q=Prawns");
  const href = await page.getByRole("main").getByRole("link", { name: /Tiger Prawns/ }).getAttribute("href");
  await page.goto(`/supermarket${href}/edit`);
  await expect(page.getByText("We couldn't find that page")).toBeVisible();
});

const SIZE = { width: 2480, height: 3508 };
const cases = [
  { type: /^Daily deal/, template: "DAILY_FRESH", format: "PNG", product: "Alphonso Mango, 1 kg", price: "₹179" },
  { type: /^Weekly offer/, template: "WEEKLY_BLAST", format: "JPEG", product: "Palakkadan Matta Rice, 5 kg", price: "₹289" },
  { type: /^Special day/, template: "FESTIVAL_SPECIAL", format: "PDF", product: "Celebration Plum Cake, 1 kg", price: "₹499" },
] as const;

for (const c of cases) {
  test(`exports ${c.template} as ${c.format} from real offers`, async ({ page }) => {
    await signIn(page, "tenant1");
    await page.goto("/supermarket/posters/create");
    await page.getByRole("radio", { name: c.type }).check({ force: true });
    const headline = unique("Deals").slice(0, 40);
    await page.getByLabel("Headline").fill(headline);
    const poster = page.getByTestId("poster");
    await expect(poster).toHaveAttribute("data-template", c.template);
    await expect(poster).toContainText(headline);
    await expect(poster).toContainText(c.product);
    await expect(poster).toContainText(c.price);
    await expect(poster).toContainText("GreenMart Supermarket");

    await page.getByRole("radio", { name: new RegExp(`^${c.format}`) }).check({ force: true });
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: `Download ${c.format}` }).click()]);
    const file = await readFile(await download.path());
    // A blank or broken render compresses to far less than this.
    expect(file.length).toBeGreaterThan(200_000);
    if (c.format === "PNG") {
      expect(file.subarray(1, 4).toString()).toBe("PNG");
      expect({ width: file.readUInt32BE(16), height: file.readUInt32BE(20) }).toEqual(SIZE);
    } else if (c.format === "JPEG") {
      expect(file.readUInt16BE(0)).toBe(0xffd8);
    } else {
      expect(file.subarray(0, 5).toString()).toBe("%PDF-");
      expect(file.toString("latin1")).toMatch(/\/MediaBox \[0 0 595\.\d+ 841\.\d+\]/);
    }

    // The metadata and the stored file are both there, then clean up.
    await page.goto("/supermarket/posters");
    const entry = page.getByRole("listitem").filter({ hasText: headline });
    await expect(entry).toContainText(c.format);
    const url = await entry.getByRole("link", { name: "Download" }).getAttribute("href");
    expect((await page.request.get(url!)).ok()).toBe(true);
    await entry.getByRole("button", { name: `Delete poster ${headline}` }).click();
    await page.getByRole("button", { name: "Delete poster", exact: true }).click();
    await expect(page.getByText("Poster deleted")).toBeVisible();
    await expect(entry).toHaveCount(0);
    expect((await page.request.get(url!)).ok()).toBe(false);
  });
}

test("can't download an empty poster", async ({ page }) => {
  await signIn(page, "tenant1");
  await page.goto("/supermarket/posters/create");
  // Retried because clicks made before the page is interactive don't stick.
  await expect(async () => {
    for (const box of await page.getByRole("checkbox").all()) await box.uncheck({ force: true, timeout: 1000 });
    await expect(page.getByText("Choose a product")).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(page.getByRole("button", { name: /^Download/ })).toBeDisabled();
});

test("still exports when a product image is broken", async ({ page }) => {
  await signIn(page, "tenant1");
  await page.route("**/product-images/**/mango.webp", (route) => route.abort());
  await page.goto("/supermarket/posters/create");
  await expect(page.getByText(/The image for Alphonso Mango, 1 kg couldn't load/)).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download PNG" }).click()]);
  expect(download.suggestedFilename()).toMatch(/\.png$/);
});

test("updates the public store profile", async ({ page }) => {
  await signIn(page, "tenant1");
  await page.goto("/supermarket/profile");
  const field = page.getByLabel("Description");
  const before = await field.inputValue();
  const text = unique("Open late this week");
  await field.fill(text);
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Store profile saved")).toBeVisible();
  await page.goto("/stores/greenmart");
  await expect(page.getByText(text)).toBeVisible();
  await page.goto("/supermarket/profile");
  await field.fill(before);
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Store profile saved")).toBeVisible();
});
