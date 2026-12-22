import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const options = { auth: { persistSession: false, autoRefreshToken: false } };

test("a recovery link lets someone set a new password, once", async ({ page }) => {
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
  const email = `reset-${Date.now()}@test.example`, password = "brand-new-password-2";
  const { data: created, error } = await admin.auth.admin.createUser({ email, password: "old-password-1", email_confirm: true });
  expect(error).toBeNull();
  try {
    const { data } = await admin.auth.admin.generateLink({ type: "recovery", email });
    const link = `/auth/callback?token_hash=${data.properties!.hashed_token}&type=recovery&next=/auth/update-password`;
    await page.goto(link);
    await expect(page.getByRole("heading", { name: "Choose a new password" })).toBeVisible();
    await page.getByLabel(/^New password/).fill(password);
    await page.getByLabel(/^(Repeat|Confirm)/).fill(password);
    await page.getByRole("button", { name: /password/i }).last().click();
    await expect(async () => {
      const signIn = await createClient(url, key, options).auth.signInWithPassword({ email, password });
      expect(signIn.error).toBeNull();
    }).toPass({ timeout: 8000 });

    await page.context().clearCookies();
    await page.goto(link);
    await expect(page).toHaveURL(/\/login\?error=link/);
  } finally {
    await admin.auth.admin.deleteUser(created.user!.id);
  }
});
