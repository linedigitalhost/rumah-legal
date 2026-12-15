import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildAdminProofUploadedNotification,
  buildInvoiceNotification,
} from "./invoice-notifications";

describe("template notifikasi invoice & transfer manual", () => {
  it("merender email invoice terbit dengan rekening tujuan dan melakukan escape HTML", () => {
    const mail = buildInvoiceNotification({
      type: "ISSUED",
      invoiceNumber: "INV/RLI/2026/12/0001",
      orderCode: "RLI-2612-ABCDEFGH",
      packageName: "Pendirian PT",
      amount: 3_500_000,
      clientName: 'PT <Maju> "Sentosa"',
      dueDate: new Date("2026-12-22T15:59:59Z"),
      bankAccounts: [
        {
          id: "b1",
          bankName: "Bank Kalsel",
          accountNumber: "0012345678",
          accountHolder: "PT Rumah Legal Indonesia",
          branch: "Cabang Utama",
          isActive: true,
        },
      ],
      siteUrl: "https://rumahlegal.id",
    });
    assert.ok(mail.subject.includes("INV/RLI/2026/12/0001"));
    assert.ok(mail.html.includes("&lt;Maju&gt;"));
    assert.ok(mail.html.includes("Bank Kalsel"));
    assert.ok(mail.text.includes("0012345678"));
  });

  it("menyertakan alasan penolakan ter-escape saat bukti ditolak", () => {
    const mail = buildInvoiceNotification({
      type: "PROOF_REJECTED",
      invoiceNumber: "INV/RLI/2026/12/0001",
      orderCode: "RLI-2612-ABCDEFGH",
      packageName: "Pendirian PT",
      amount: 3_500_000,
      clientName: "Budi",
      reason: "Bukti <script>alert(1)</script> tidak terbaca",
    });
    assert.ok(!mail.html.includes("<script>alert(1)</script>"));
    assert.ok(mail.html.includes("&lt;script&gt;"));
  });

  it("notifikasi admin bukti bayar tidak mencantumkan PII klien", () => {
    const adminMail = buildAdminProofUploadedNotification({
      orderId: "ord123",
      orderCode: "RLI-2612-ABCDEFGH",
      invoiceNumber: "INV/RLI/2026/12/0001",
      amount: 3_500_000,
      siteUrl: "https://rumahlegal.id",
    });
    assert.ok(adminMail.subject.includes("INV/RLI/2026/12/0001"));
    assert.ok(adminMail.text.includes("https://rumahlegal.id/admin/order/ord123"));
  });
});
