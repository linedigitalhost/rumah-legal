import { expect, test } from "@playwright/test";

import { signInWithCredentials, signOut } from "./fixtures/auth-helpers";
import {
  createSyntheticJpg,
  createSyntheticPng,
  E2E_ACCOUNTS,
  E2E_PACKAGE,
  readCapturedEmails,
  SYNTHETIC_HTML_INVALID,
} from "./fixtures/synthetic";

test.describe("T6.1 — Invoice, Rekening Transfer Manual & Bukti Pembayaran", () => {
  test("terbit invoice, tolak/terima bukti transfer manual, PDF, dan isolasi berkas", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    // 1. Client 1 ajukan order sintetis terlebih dahulu.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.client1.email,
      password: E2E_ACCOUNTS.client1.password,
      expectedRedirectPrefix: "/akun",
    });

    await page.goto(`/akun/order/baru?paket=${encodeURIComponent(E2E_PACKAGE.packageSlug)}`);
    await page.getByRole("button", { name: "Buat Draf & Mulai Mengisi" }).click();
    await page.waitForURL(/langkah=formulir/);

    await page.locator("#order-field-namaPerusahaan").fill("CV Bayar Sintetis");
    await page.getByRole("button", { name: /Simpan & Lanjut ke Dokumen/i }).click();
    await page.waitForURL(/langkah=dokumen/);

    const pngBuf = await createSyntheticPng();
    const jpgBuf = await createSyntheticJpg();

    await page.locator('input[type="file"][name="file"]').first().setInputFiles({
      name: "syarat-inv.png",
      mimeType: "image/png",
      buffer: pngBuf,
    });
    await page.getByRole("button", { name: "Unggah", exact: true }).click();
    await expect(page.getByText("syarat-inv.png")).toBeVisible();

    await page.getByRole("link", { name: /Lanjut ke Ringkasan & Ajukan/i }).click();
    await page.getByRole("button", { name: "Ajukan Order" }).click();
    await page.waitForURL(/terkirim=1/);

    const orderCode = (await page.locator("dl dd.font-mono").first().textContent())?.trim() ?? "";
    expect(orderCode).toMatch(/^RLI-\d{4}-[A-Z0-9]+$/);
    await signOut(page);

    // 2. Admin membuat dan langsung menerbitkan invoice dari halaman detail order.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.admin.email,
      password: E2E_ACCOUNTS.admin.password,
      backupCode: E2E_ACCOUNTS.admin.backupCodes[2],
      expectedRedirectPrefix: "/admin",
    });

    await page.goto(`/admin/order?q=${encodeURIComponent(orderCode)}`);
    await page.locator(`tr:has-text("${orderCode}") a:has-text("Detail")`).first().click();
    await page.waitForURL(/\/admin\/order\//);
    const adminOrderUrl = page.url();

    await page.locator("#inv-desc").fill("Termin pelunasan uji E2E");
    await page.getByRole("button", { name: "Buat & Terbitkan" }).click();
    await expect(page.getByText(/INV\/RLI\/\d{4}\/\d{2}\/\d+/).first()).toBeVisible();
    await signOut(page);

    // 3. Client 1 melihat invoice terbit & ajakan hubungi admin saat rekening kosong, serta mengunduh Invoice PDF.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.client1.email,
      password: E2E_ACCOUNTS.client1.password,
      expectedRedirectPrefix: "/akun",
    });
    await page.goto(`/akun/order/${encodeURIComponent(orderCode)}`);
    await expect(page.locator('a[href="/kontak"]', { hasText: "hubungi admin" })).toBeVisible();

    const pdfHref = await page
      .locator('a[href^="/api/invoices/"][href$="/pdf"]')
      .first()
      .getAttribute("href");
    expect(pdfHref).toBeTruthy();
    const invPdfRes = await page.request.get(pdfHref!);
    expect(invPdfRes.status()).toBe(200);
    expect(invPdfRes.headers()["content-type"]).toContain("application/pdf");

    // 4. Client 1 menguji penolakan berkas invalid, lalu mengunggah bukti bayar JPG sintetis.
    const proofInput = page
      .locator('section:has-text("Tagihan & Invoice") input[type="file"][name="file"]')
      .first();
    await proofInput.setInputFiles({
      name: "bukti-palsu.html",
      mimeType: "text/html",
      buffer: SYNTHETIC_HTML_INVALID,
    });
    await page.getByRole("button", { name: "Kirim Bukti Transfer" }).click();
    await expect(
      page.locator('[role="alert"]:not(#__next-route-announcer__)').first(),
    ).toContainText(/Format file tidak didukung/i);

    await proofInput.setInputFiles({
      name: "bukti-uji.jpg",
      mimeType: "image/jpeg",
      buffer: jpgBuf,
    });
    await page.getByRole("button", { name: "Kirim Bukti Transfer" }).click();
    await expect(page.getByText(/menunggu verifikasi admin/i).first()).toBeVisible();

    const proofHref = await page
      .locator('a[href^="/api/files/"]', { hasText: "Lihat Bukti" })
      .first()
      .getAttribute("href");
    expect(proofHref).toBeTruthy();
    await signOut(page);

    // 5. Client 2 tidak diizinkan mengunduh bukti bayar milik Client 1.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.client2.email,
      password: E2E_ACCOUNTS.client2.password,
      expectedRedirectPrefix: "/akun",
    });
    const forbiddenProofRes = await page.request.get(proofHref!);
    expect(forbiddenProofRes.status()).toBe(404);
    await signOut(page);

    // 6. Admin menambahkan rekening bank di /admin/pembayaran dan menolak bukti bayar terlebih dahulu.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.admin.email,
      password: E2E_ACCOUNTS.admin.password,
      backupCode: E2E_ACCOUNTS.admin.backupCodes[3],
      expectedRedirectPrefix: "/admin",
    });

    await page.goto("/admin/pembayaran");
    await page.locator("#new-bank-name").fill("Bank Uji E2E");
    await page.locator("#new-bank-num").fill("9900112233");
    await page.locator("#new-bank-holder").fill("PT Sintetis Legal Indonesia");
    await page.getByRole("button", { name: "Tambah Rekening" }).click();
    await expect(page.getByText("Rekening tujuan transfer berhasil ditambahkan.")).toBeVisible();

    await page.goto(adminOrderUrl);
    await page.getByRole("button", { name: "Tolak Bukti" }).click();
    await page
      .locator('textarea[name="reason"]')
      .fill("Nominal bukti tidak terbaca, mohon unggah ulang.");
    await page.getByRole("button", { name: "Kirim Penolakan Bukti" }).click();
    await expect(page.getByText(/ditolak dan email pemberitahuan dikirim/i)).toBeVisible();
    await signOut(page);

    // 7. Client 1 melihat alasan penolakan & rekening Bank Uji E2E, lalu mengunggah ulang bukti.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.client1.email,
      password: E2E_ACCOUNTS.client1.password,
      expectedRedirectPrefix: "/akun",
    });
    await page.goto(`/akun/order/${encodeURIComponent(orderCode)}`);
    await expect(page.getByText("9900112233")).toBeVisible();
    await expect(page.getByText("Nominal bukti tidak terbaca, mohon unggah ulang.")).toBeVisible();

    await page
      .locator('section:has-text("Tagihan & Invoice") input[type="file"][name="file"]')
      .first()
      .setInputFiles({
        name: "bukti-uji-ulang.jpg",
        mimeType: "image/jpeg",
        buffer: jpgBuf,
      });
    await page.getByRole("button", { name: /Kirim Bukti Transfer|Unggah Ulang Bukti/i }).click();
    await expect(page.getByText(/menunggu verifikasi admin/i).first()).toBeVisible();
    await signOut(page);

    // 8. Admin menandai Lunas -> Client 1 mengunduh Kwitansi PDF & log audit lengkap.
    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.admin.email,
      password: E2E_ACCOUNTS.admin.password,
      backupCode: E2E_ACCOUNTS.admin.backupCodes[4],
      expectedRedirectPrefix: "/admin",
    });
    await page.goto(adminOrderUrl);
    await page.getByRole("button", { name: "Tandai Lunas" }).click();
    await expect(page.getByText("Lunas", { exact: true }).first()).toBeVisible();
    await signOut(page);

    await signInWithCredentials(page, {
      email: E2E_ACCOUNTS.client1.email,
      password: E2E_ACCOUNTS.client1.password,
      expectedRedirectPrefix: "/akun",
    });
    await page.goto(`/akun/order/${encodeURIComponent(orderCode)}`);
    await expect(page.getByRole("link", { name: "Unduh Kwitansi PDF" })).toBeVisible();
    const receiptRes = await page.request.get(pdfHref!);
    expect(receiptRes.status()).toBe(200);
    expect(receiptRes.headers()["content-type"]).toContain("application/pdf");

    if (process.env.E2E_SMTP_LOG) {
      const mails = readCapturedEmails();
      const subjects = mails.map((m) => m.subject).join(" | ");
      expect(subjects).toContain("Pembayaran");
    }
  });
});
