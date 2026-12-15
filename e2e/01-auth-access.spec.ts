import { expect, test } from "@playwright/test";

import { signInWithCredentials, signOut } from "./fixtures/auth-helpers";
import { E2E_ACCOUNTS } from "./fixtures/synthetic";

test.describe("T6.1 — Login, 2FA, dan Kontrol Akses Peran", () => {
  test("tamu dialihkan ke /masuk saat membuka rute privat", async ({ page }) => {
    await page.goto("/akun/order");
    await expect(page).toHaveURL(/\/masuk\?next=/);

    await page.goto("/admin/order");
    await expect(page).toHaveURL(/\/masuk\?next=/);
  });

  test("klien dapat masuk ke /akun dan ditolak dari rute /admin", async ({ page }) => {
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.client1.email,
      password: E2E_ACCOUNTS.client1.password,
      expectedRedirectPrefix: "/akun",
    });

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/akun/);

    await signOut(page);
  });

  test("staf 2FA hanya mengakses Order & Lead, ditolak dari Pembayaran & Statistik", async ({
    page,
  }) => {
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.staff.email,
      password: E2E_ACCOUNTS.staff.password,
      backupCode: E2E_ACCOUNTS.staff.backupCodes[0],
      expectedRedirectPrefix: "/admin",
    });

    const nav = page.locator("aside nav, nav[aria-label='Navigasi admin']").first();
    await expect(nav.getByRole("link", { name: "Order", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Pembayaran" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Statistik" })).toHaveCount(0);

    await page.goto("/admin/pembayaran");
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto("/admin/statistik");
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto("/admin/pengguna");
    await expect(page).toHaveURL(/\/admin$/);

    await signOut(page);
  });

  test("direktur 2FA memiliki akses baca saja di Pembayaran & Statistik", async ({ page }) => {
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.director.email,
      password: E2E_ACCOUNTS.director.password,
      backupCode: E2E_ACCOUNTS.director.backupCodes[0],
      expectedRedirectPrefix: "/admin",
    });

    await page.goto("/admin/pembayaran");
    await expect(
      page.getByRole("heading", { level: 1, name: /Pembayaran & Rekening/i }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Tambah Rekening/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Tandai Lunas/i })).toHaveCount(0);

    await page.goto("/admin/statistik");
    await expect(
      page.getByRole("heading", { level: 1, name: /Statistik & Laporan/i }),
    ).toBeVisible();

    await signOut(page);
  });
});
