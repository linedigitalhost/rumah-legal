import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ORDER_STATUSES } from "@/lib/order-status";

import {
  buildAdminOrderSubmittedNotification,
  buildOrderStatusNotification,
} from "./order-notifications";

describe("template notifikasi order", () => {
  it("menghasilkan subjek, teks, HTML, dan ringkasan untuk semua status", () => {
    for (const status of ORDER_STATUSES) {
      const rendered = buildOrderStatusNotification({
        code: "RLI-2612-0001",
        packageName: "Pendirian PT",
        clientName: "Budi Santoso",
        to: status,
        siteUrl: "https://rumahlegal.com",
      });
      assert.ok(rendered.subject.includes("RLI-2612-0001"));
      assert.ok(rendered.text.includes("Pendirian PT"));
      assert.ok(rendered.text.includes("https://rumahlegal.com/akun/order/RLI-2612-0001"));
      assert.ok(rendered.shortText.includes("RLI-2612-0001"));
      assert.ok(rendered.html.includes("Budi Santoso"));
    }
  });

  it("melakukan escape HTML atas nama klien dan catatan", () => {
    const rendered = buildOrderStatusNotification({
      code: "RLI-2612-0002",
      packageName: "Pendirian CV",
      clientName: "<script>alert(1)</script>",
      to: "NEEDS_REVISION",
      note: 'Lengkapi <img src="x" onerror="alert(2)"> segera',
      siteUrl: "https://rumahlegal.com/",
    });

    assert.equal(rendered.html.includes("<script>"), false);
    assert.equal(rendered.html.includes("<img"), false);
    assert.ok(rendered.html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    assert.ok(rendered.html.includes("&lt;img src=&quot;x&quot;"));
    assert.ok(rendered.text.includes("Catatan tim:"));
  });

  it("membuat notifikasi internal admin tanpa menyertakan PII", () => {
    const adminNotice = buildAdminOrderSubmittedNotification({
      orderId: "ord_123",
      code: "RLI-2612-0003",
      packageName: "Konsultasi Hukum",
      siteUrl: "https://rumahlegal.com",
    });

    assert.ok(adminNotice.subject.includes("RLI-2612-0003"));
    assert.ok(adminNotice.text.includes("https://rumahlegal.com/admin/order/ord_123"));
  });
});
