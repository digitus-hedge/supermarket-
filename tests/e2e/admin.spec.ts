import { expect, test } from "@playwright/test";
import { signIn, unique } from "./helpers";

test.describe("access control", () => {
  test("rejects a wrong password", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("admin@kadapulse.demo");
    await page.getByLabel("Password").fill("definitely-wrong");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("That email and password don't match")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("sends signed-out visitors to sign in", async ({ page }) => {
    for (const path of ["/admin/dashboard", "/admin/stores", "/supermarket/dashboard", "/supermarket/posters/create"]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path)}`));
    }
  });

  test("keeps each role in its own portal, and signs out", async ({ page }) => {
    await signIn(page, "admin");
    await page.goto("/supermarket/offers");
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await page.reload();
    await expect(page.getByRole("heading", { name: /^Hello/ })).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/login\?next/);
  });
});

test("registers a store, adds a login, and that login works", async ({ page, browser }) => {
  await signIn(page, "admin");
  const name = unique("Test Mart"), email = `mgr-${Date.now()}@test.example`, password = "first-password-1";
  await page.goto("/admin/stores/new");
  await page.getByRole("button", { name: "Register store" }).click();
  await expect(page.getByText("Enter the store name")).toBeVisible();

  await page.getByLabel("Store name").fill(name);
  await expect(page.getByLabel("Web address")).toHaveValue(name.toLowerCase().replaceAll(" ", "-"));
  await page.getByLabel("State").selectOption({ label: "Kerala" });
  await page.getByLabel("District").selectOption({ label: "Ernakulam" });
  await page.getByLabel("Region").selectOption({ label: "Aluva" });
  await page.getByLabel("Area").selectOption({ label: "Kalamassery" });
  await page.getByRole("button", { name: "Register store" }).click();
  await expect(page).toHaveURL(/\/admin\/stores\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

  await page.getByLabel("Contact phone").fill("+91 484 555 0999");
  await page.getByLabel("Store logo").setInputFiles("supabase/seed-assets/logos/greenmart.webp");
  await expect(page.getByRole("button", { name: "Remove image" })).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Store details saved")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Contact phone")).toHaveValue("+91 484 555 0999");

  await page.getByRole("button", { name: "Add login" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Test Manager");
  await dialog.getByLabel("Email").fill(email);
  await dialog.getByLabel("Temporary password").fill(password);
  await dialog.getByRole("button", { name: "Create login" }).click();
  await expect(page.getByText(email)).toBeVisible();

  const other = await browser.newContext();
  const manager = await other.newPage();
  await manager.goto("/login");
  await manager.getByLabel("Email").fill(email);
  await manager.getByLabel("Password").fill(password);
  await manager.getByRole("button", { name: "Sign in" }).click();
  await expect(manager.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(manager.getByText("No offers yet")).toBeVisible();
  await other.close();

  await page.getByRole("button", { name: "Remove login for Test Manager" }).click();
  await page.getByRole("button", { name: "Remove login", exact: true }).click();
  await expect(page.getByText(email)).toHaveCount(0);
  await page.getByRole("button", { name: `Suspend ${name}` }).click();
  await page.getByRole("button", { name: "Suspend store" }).click();
  await expect(page.getByText("This store is suspended")).toBeVisible();
});

test("suspending a store hides it, locks its team, and is reversible", async ({ browser }) => {
  const [adminPage, tenantPage, shopper] = await Promise.all([0, 1, 2].map(async () => (await browser.newContext()).newPage())) as [import("@playwright/test").Page, import("@playwright/test").Page, import("@playwright/test").Page];
  await signIn(adminPage, "admin");
  await signIn(tenantPage, "tenant2");
  // Open before the suspension, so this proves the server checks again.
  await tenantPage.goto("/supermarket/posters/create");
  const download = tenantPage.getByRole("button", { name: "Download PNG" });
  await expect(download).toBeEnabled();

  const toggle = async (action: "Suspend" | "Reactivate") => {
    await adminPage.goto("/admin/stores?q=FreshBasket");
    await adminPage.getByRole("button", { name: `${action} FreshBasket Hypermarket` }).click();
    await adminPage.getByRole("button", { name: `${action} store` }).click();
    await expect(adminPage.getByRole("button", { name: `${action === "Suspend" ? "Reactivate" : "Suspend"} FreshBasket Hypermarket` })).toBeVisible();
  };

  await shopper.goto("/offers?area=all&q=Seer");
  await expect(shopper.getByText(/^1 offer$/)).toBeVisible();
  await toggle("Suspend");
  try {
    await shopper.reload();
    await expect(shopper.getByText(/^0 offers$/)).toBeVisible();
    expect((await shopper.goto("/stores/freshbasket"))?.status()).toBe(404);

    let downloaded = false;
    tenantPage.on("download", () => { downloaded = true; });
    await download.click();
    await expect(tenantPage.getByText(/Your store is suspended, so changes are turned off/)).toBeVisible();
    expect(downloaded).toBe(false);
    await tenantPage.goto("/supermarket/offers");
    await expect(tenantPage.getByText("Your store is suspended")).toBeVisible();
    await expect(tenantPage.getByRole("link", { name: "New offer" })).toHaveCount(0);
    await expect(tenantPage.getByRole("button", { name: /^Delete/ })).toHaveCount(0);
    await tenantPage.goto("/supermarket/posters/create");
    await expect(tenantPage.getByText("Posters are turned off")).toBeVisible();
  } finally {
    await toggle("Reactivate");
  }
  await shopper.goto("/offers?area=all&q=Seer");
  await expect(shopper.getByText(/^1 offer$/)).toBeVisible();
});

test("searches stores, and protects areas that are in use", async ({ page }) => {
  await signIn(page, "admin");
  await page.goto("/admin/stores");
  await page.getByLabel("Search by store name").fill("green");
  await expect(page).toHaveURL(/q=green/);
  await expect(page.getByRole("link", { name: /GreenMart/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Malabar Hyper/ })).toHaveCount(0);

  const state = unique("Teststate");
  await page.goto("/admin/areas");
  await page.getByRole("button", { name: "Add state" }).click();
  await page.getByRole("dialog").getByLabel("Name").fill(state);
  await page.getByRole("dialog").getByRole("button", { name: "Add state" }).click();
  await expect(page.getByRole("heading", { name: state })).toBeVisible();
  await page.getByRole("button", { name: `Delete ${state}` }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("heading", { name: state })).toHaveCount(0);

  await page.getByRole("button", { name: "Delete Kakkanad" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("Stores are still registered in this area")).toBeVisible();
});
