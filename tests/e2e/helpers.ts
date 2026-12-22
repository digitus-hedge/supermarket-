import { expect, type Page } from "@playwright/test";

const PASSWORDS = { admin: "SEED_ADMIN_PASSWORD", tenant1: "SEED_TENANT1_PASSWORD", tenant2: "SEED_TENANT2_PASSWORD" } as const;

export async function signIn(page: Page, who: keyof typeof PASSWORDS) {
  const password = process.env[PASSWORDS[who]];
  if (!password) throw new Error(`Set ${PASSWORDS[who]} in .env.local and run the seed again`);
  await page.goto("/login");
  await page.getByLabel("Email").fill(`${who}@kadapulse.demo`);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(who === "admin" ? /\/admin\/dashboard$/ : /\/supermarket\/dashboard$/);
}

export const unique = (name: string) => `${name} ${Date.now().toString(36)}`;
