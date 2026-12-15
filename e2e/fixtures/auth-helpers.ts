import { expect, type Page } from "@playwright/test";

export async function signInWithCredentials(
  page: Page,
  {
    email,
    password,
    backupCode,
    expectedRedirectPrefix,
  }: {
    email: string;
    password: string;
    backupCode?: string;
    expectedRedirectPrefix: string;
  },
) {
  await page.goto("/masuk");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();

  if (backupCode) {
    await page.waitForURL(/\/masuk\/dua-langkah/);
    await page.locator("summary", { hasText: "Tidak bisa membuka aplikasi autentikator?" }).click();
    await page.locator("#auth-backup").fill(backupCode);
    await page.getByRole("button", { name: "Pakai Kode Cadangan" }).click();
  }

  await page.waitForURL(
    new RegExp(`${expectedRedirectPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`),
  );
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Keluar" }).first().click();
  await expect(page).toHaveURL(/\/(masuk|$)/);
}
