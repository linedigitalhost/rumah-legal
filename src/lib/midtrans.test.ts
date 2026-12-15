import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildMidtransOrderId,
  classifyMidtransNotification,
  computeMidtransSignature,
  midtransWebhookSchema,
  parseInvoiceNumberFromMidtransOrderId,
  parseMidtransGrossAmount,
  verifyMidtransSignature,
} from "./midtrans";

describe("midtrans helper & signature verification", () => {
  const serverKey = "SB-Mid-server-TestSecretKey12345";

  it("membentuk dan mengurai nomor invoice dari order_id Midtrans dengan aman", () => {
    const orderId = buildMidtransOrderId("INV/RLI/2026/12/0001", "a9f8c2");
    assert.equal(orderId, "INV-RLI-2026-12-0001-a9f8c2");
    assert.ok(orderId.length <= 50);
    assert.equal(parseInvoiceNumberFromMidtransOrderId(orderId), "INV/RLI/2026/12/0001");
    assert.equal(
      parseInvoiceNumberFromMidtransOrderId("INV/RLI/2026/12/0001"),
      "INV/RLI/2026/12/0001",
    );
    assert.equal(parseInvoiceNumberFromMidtransOrderId("RANDOM-ORDER-123"), null);
  });

  it("mengurai gross_amount bulat (.00) dan menolak angka pecahan tidak utuh", () => {
    assert.equal(parseMidtransGrossAmount("4250000.00"), 4250000);
    assert.equal(parseMidtransGrossAmount("4250000"), 4250000);
    assert.equal(parseMidtransGrossAmount(4250000), 4250000);
    assert.equal(parseMidtransGrossAmount("4250000.50"), null);
    assert.equal(parseMidtransGrossAmount("0.00"), null);
    assert.equal(parseMidtransGrossAmount("-1000"), null);
  });

  it("memverifikasi signature SHA-512 valid dan menolak tanda tangan/nominal/order yang diubah", () => {
    const sig = computeMidtransSignature({
      orderId: "INV-RLI-2026-12-0001-abc123",
      statusCode: "200",
      grossAmount: "4250000.00",
      serverKey,
    });

    assert.equal(
      verifyMidtransSignature({
        orderId: "INV-RLI-2026-12-0001-abc123",
        statusCode: "200",
        grossAmount: "4250000.00",
        serverKey,
        signatureKey: sig.toUpperCase(),
      }),
      true,
    );

    assert.equal(
      verifyMidtransSignature({
        orderId: "INV-RLI-2026-12-0001-abc123",
        statusCode: "200",
        grossAmount: "100.00",
        serverKey,
        signatureKey: sig,
      }),
      false,
    );

    assert.equal(
      verifyMidtransSignature({
        orderId: "INV-RLI-2026-12-0001-abc123",
        statusCode: "200",
        grossAmount: "4250000.00",
        serverKey: "",
        signatureKey: sig,
      }),
      false,
    );
  });

  it("mengklasifikasikan status transaksi Midtrans dengan aman", () => {
    assert.equal(classifyMidtransNotification("settlement"), "PAID");
    assert.equal(classifyMidtransNotification("capture", "accept"), "PAID");
    assert.equal(classifyMidtransNotification("capture", "challenge"), "PENDING");
    assert.equal(classifyMidtransNotification("capture", "deny"), "FAILED");
    assert.equal(classifyMidtransNotification("pending"), "PENDING");
    assert.equal(classifyMidtransNotification("expire"), "FAILED");
    assert.equal(classifyMidtransNotification("unknown_status"), "IGNORED");
  });

  it("memvalidasi payload webhook melalui zod", () => {
    const sig = computeMidtransSignature({
      orderId: "INV-RLI-2026-12-0001-abc123",
      statusCode: "200",
      grossAmount: "4250000.00",
      serverKey,
    });
    const parsed = midtransWebhookSchema.safeParse({
      order_id: "INV-RLI-2026-12-0001-abc123",
      status_code: "200",
      gross_amount: "4250000.00",
      signature_key: sig,
      transaction_status: "settlement",
      custom_field1: "INV/RLI/2026/12/0001",
    });
    assert.equal(parsed.success, true);
  });
});
