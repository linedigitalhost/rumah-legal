import { expect, test } from "@playwright/test";

import { signInWithCredentials, signOut } from "./fixtures/auth-helpers";
import {
  createSyntheticPng,
  E2E_ACCOUNTS,
  E2E_PACKAGE,
  readCapturedEmails,
  SYNTHETIC_HTML_INVALID,
  SYNTHETIC_PDF,
} from "./fixtures/synthetic";

test.describe("T6.1 — Alur Order, Upload Berkas, Status Lifecycle, Isolasi & Cek Status", () => {
  test("siklus lengkap pengajuan order hingga selesai dan unduh hasil", async ({ page }) => {
    test.setTimeout(120_000);
    // 1. Client 1 masuk & mulai membuat draf order paket sintetis.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.client1.email,
      password: E2E_ACCOUNTS.client1.password,
      expectedRedirectPrefix: "/akun",
    });

    await page.goto(`/akun/order/baru?paket=${encodeURIComponent(E2E_PACKAGE.packageSlug)}`);
    await expect(
      page.getByRole("heading", { level: 2, name: E2E_PACKAGE.packageName }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Buat Draf & Mulai Mengisi" }).click();

    await page.waitForURL(/\/akun\/order\/baru\?draf=.*&langkah=formulir/);

    // 2. Isi formulir dinamis & simpan menuju langkah dokumen.
    await page.locator("#order-field-namaPerusahaan").fill("PT Sintetis Nusantara Jaya");
    await page.locator("#order-field-catatanPemohon").fill("Pengujian E2E terisolasi");
    await page.getByRole("button", { name: /Simpan & Lanjut ke Dokumen/i }).click();
    await page.waitForURL(/langkah=dokumen/);

    // 3. Tolak berkas HTML palsu (magic-byte check), lalu unggah PNG sintetis valid.
    const fileInput = page.locator('input[type="file"][name="file"]').first();
    await fileInput.setInputFiles({
      name: "berkas-palsu.html",
      mimeType: "text/html",
      buffer: SYNTHETIC_HTML_INVALID,
    });
    await page.getByRole("button", { name: "Unggah", exact: true }).click();
    await expect(
      page.locator('[role="alert"]:not(#__next-route-announcer__)').first(),
    ).toContainText(/Format|tidak didukung|JPG|PNG|PDF/i);

    await fileInput.setInputFiles({
      name: "identitas-sintetis.png",
      mimeType: "image/png",
      buffer: await createSyntheticPng(),
    });
    await page.getByRole("button", { name: "Unggah", exact: true }).click();
    await expect(page.getByText("identitas-sintetis.png")).toBeVisible();

    // Catat tautan berkas privat untuk uji isolasi lintas klien.
    const reqFileHref = await page
      .locator('a[href^="/api/files/"]', { hasText: "Unduh" })
      .first()
      .getAttribute("href");
    expect(reqFileHref).toBeTruthy();

    // 4. Lanjut ke ringkasan & ajukan order.
    await page.getByRole("link", { name: /Lanjut ke Ringkasan & Ajukan/i }).click();
    await page.waitForURL(/langkah=ringkasan/);
    await page.getByRole("button", { name: "Ajukan Order" }).click();
    await page.waitForURL(/terkirim=1/);

    await expect(
      page.getByRole("heading", { level: 1, name: "Order Berhasil Diajukan" }),
    ).toBeVisible();
    const orderCode = (await page.locator("dl dd.font-mono").first().textContent())?.trim() ?? "";
    expect(orderCode).toMatch(/^RLI-\d{4}-[A-Z0-9]+$/);

    await signOut(page);

    // 5. Client 2 tidak boleh mengakses detail order maupun file milik Client 1.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.client2.email,
      password: E2E_ACCOUNTS.client2.password,
      expectedRedirectPrefix: "/akun",
    });

    await page.goto(`/akun/order/${encodeURIComponent(orderCode)}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Order Tidak Ditemukan" }),
    ).toBeVisible();

    const crossFileRes = await page.request.get(reqFileHref!);
    expect(crossFileRes.status()).toBe(404);

    await signOut(page);

    // 6. Halaman publik /cek-status menampilkan status tanpa membocorkan PII klien.
    await page.goto("/cek-status");
    await page.locator("#cek-status-code").fill(orderCode);
    await page.getByRole("button", { name: "Cek Status" }).click();

    await expect(page.locator("#public-status-heading")).toContainText(E2E_PACKAGE.packageName);
    await expect(page.locator("section[aria-live='polite']")).toContainText("Diajukan");
    const publicText = await page.locator("section[aria-live='polite']").textContent();
    expect(publicText).not.toContain(E2E_ACCOUNTS.client1.email);
    expect(publicText).not.toContain("identitas-sintetis.png");

    // 7. Admin memproses order: Diajukan -> Verifikasi -> Perlu Perbaikan -> Verifikasi -> Diproses -> Selesai + Hasil PDF.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.admin.email,
      password: E2E_ACCOUNTS.admin.password,
      backupCode: E2E_ACCOUNTS.admin.backupCodes[0],
      expectedRedirectPrefix: "/admin",
    });

    await page.goto(`/admin/order?q=${encodeURIComponent(orderCode)}`);
    await page.locator(`tr:has-text("${orderCode}") a:has-text("Detail")`).first().click();
    await page.waitForURL(/\/admin\/order\/[a-z0-9]+/i);
    const adminOrderUrl = page.url();

    // Pastikan Admin dapat mengunduh dokumen persyaratan klien.
    const adminReqRes = await page.request.get(reqFileHref!);
    expect(adminReqRes.status()).toBe(200);

    // SUBMITTED -> VERIFYING
    await page.locator("#order-next-status").selectOption("VERIFYING");
    await page.getByRole("button", { name: "Perbarui Status Order" }).click();
    await expect(page.getByText("Verifikasi", { exact: true }).first()).toBeVisible();

    // VERIFYING -> NEEDS_REVISION
    await page.locator("#order-next-status").selectOption("NEEDS_REVISION");
    await page
      .locator('textarea[name="note"]')
      .fill("Mohon periksa kembali ringkasan kebutuhan pada formulir.");
    await page.getByRole("button", { name: "Perbarui Status Order" }).click();
    await expect(page.getByText("Perlu Perbaikan", { exact: true }).first()).toBeVisible();

    await signOut(page);

    // 8. Client 1 mengirim ulang ke verifikasi.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.client1.email,
      password: E2E_ACCOUNTS.client1.password,
      expectedRedirectPrefix: "/akun",
    });
    await page.goto(`/akun/order/${encodeURIComponent(orderCode)}`);
    await expect(
      page.getByText("Mohon periksa kembali ringkasan kebutuhan pada formulir.").first(),
    ).toBeVisible();
    await page.getByRole("button", { name: "Kirim Perbaikan ke Verifikasi" }).click();
    await expect(page.getByText("Verifikasi", { exact: true }).first()).toBeVisible();
    await signOut(page);

    // 9. Admin melanjutkan Verifikasi -> Diproses -> unggah hasil PDF -> Selesai.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.admin.email,
      password: E2E_ACCOUNTS.admin.password,
      backupCode: E2E_ACCOUNTS.admin.backupCodes[1],
      expectedRedirectPrefix: "/admin",
    });
    await page.goto(adminOrderUrl);

    await page.locator("#order-next-status").selectOption("IN_PROGRESS");
    await page.getByRole("button", { name: "Perbarui Status Order" }).click();
    await expect(page.getByText("Diproses", { exact: true }).first()).toBeVisible();

    await page.locator("#result-file-input").setInputFiles({
      name: "dokumen-hasil-sintetis.pdf",
      mimeType: "application/pdf",
      buffer: SYNTHETIC_PDF,
    });
    await page.getByRole("button", { name: "Unggah Hasil" }).click();
    await expect(page.getByText("dokumen-hasil-sintetis.pdf")).toBeVisible();

    await page.locator("#order-next-status").selectOption("COMPLETED");
    await page.getByRole("button", { name: "Perbarui Status Order" }).click();
    await expect(page.getByText("Selesai", { exact: true }).first()).toBeVisible();
    await signOut(page);

    // 10. Client 1 mengunduh hasil & /cek-status menampilkan Selesai.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.client1.email,
      password: E2E_ACCOUNTS.client1.password,
      expectedRedirectPrefix: "/akun",
    });
    await page.goto(`/akun/order/${encodeURIComponent(orderCode)}`);
    await expect(page.getByText("dokumen-hasil-sintetis.pdf")).toBeVisible();
    const resultHref = await page
      .locator('section:has-text("Dokumen Hasil") a[href^="/api/files/"]')
      .first()
      .getAttribute("href");
    expect(resultHref).toBeTruthy();
    const resultRes = await page.request.get(resultHref!);
    expect(resultRes.status()).toBe(200);
    expect(resultRes.headers()["content-type"]).toContain("application/pdf");
    await signOut(page);

    await page.goto("/cek-status");
    await page.locator("#cek-status-code").fill(orderCode);
    await page.getByRole("button", { name: "Cek Status" }).click();
    await expect(page.locator("section[aria-live='polite']")).toContainText("Selesai");

    // Verifikasi notifikasi email terkirim lewat MockSMTP bila diaktifkan.
    if (process.env.E2E_SMTP_LOG) {
      const mails = readCapturedEmails();
      expect(mails.some((m) => m.to.some((t) => t.includes(E2E_ACCOUNTS.client1.email)))).toBe(
        true,
      );
    }
  });
});
