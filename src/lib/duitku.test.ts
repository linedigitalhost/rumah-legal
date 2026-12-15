import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { describe, it, test } from "node:test";

import {
  buildGatewayOrderId,
  classifyDuitkuResult,
  duitkuStatusSchema,
  computeDuitkuCallbackSignature,
  createDuitkuRequestSignature,
  createDuitkuStatusSignature,
  getDuitkuEndpoints,
  duitkuCallbackSchema,
  isDuitkuPaymentUrl,
  parseGatewayAmount,
  parseInvoiceNumberFromGatewayOrderId,
  verifyDuitkuCallbackSignature,
} from "./duitku";

const apiKey = "kunci-uji";
const payload = {
  merchantCode: "DUJI",
  amount: "4250000",
  merchantOrderId: "INV-RLI-2026-12-0001-abc123",
  reference: "REF1",
  paymentCode: "VA",
  resultCode: "00",
  publisherOrderId: "PUB1",
};
const hmac = (value: string) => createHmac("sha256", apiKey).update(value).digest("hex");

describe("integrasi Duitku", () => {
  it("menandatangani permintaan sesuai rumus versi 2", () => {
    const body = '{"paymentAmount":1000}';
    const bodyHash = createHash("sha256").update(body).digest("hex");
    assert.equal(
      createDuitkuRequestSignature({
        merchantCode: "DUJI",
        timestamp: "1700000000000",
        body,
        apiKey,
      }),
      hmac(`DUJI1700000000000${bodyHash}`),
    );
  });

  it("memisahkan endpoint produksi dan sandbox untuk invoice serta pengecekan status", () => {
    assert.deepEqual(getDuitkuEndpoints(true), {
      createInvoiceUrl: "https://api-prod.duitku.com/api/merchant/createInvoice",
      transactionStatusUrl: "https://passport.duitku.com/webapi/api/merchant/transactionStatus",
    });
    assert.deepEqual(getDuitkuEndpoints(false), {
      createInvoiceUrl: "https://api-sandbox.duitku.com/api/merchant/createInvoice",
      transactionStatusUrl: "https://sandbox.duitku.com/webapi/api/merchant/transactionStatus",
    });
  });

  it("menandatangani pengecekan status dengan kode merchant dan ID percobaan", () => {
    assert.equal(
      createDuitkuStatusSignature(payload.merchantCode, payload.merchantOrderId, apiKey),
      hmac("DUJIINV-RLI-2026-12-0001-abc123"),
    );
  });

  it("menerima callback asli dan menolak yang diubah", () => {
    const signature = hmac("DUJI4250000INV-RLI-2026-12-0001-abc123REF1VA00PUB1");
    assert.equal(computeDuitkuCallbackSignature(payload, apiKey), signature);
    const data = duitkuCallbackSchema.parse({ ...payload, signature });
    assert.equal(verifyDuitkuCallbackSignature(data, apiKey), true);
    assert.equal(verifyDuitkuCallbackSignature({ ...data, amount: "100" }, apiKey), false);
    assert.equal(verifyDuitkuCallbackSignature({ ...data, resultCode: "01" }, apiKey), false);
    assert.equal(verifyDuitkuCallbackSignature(data, ""), false);
  });

  it("hanya kode 00 yang berarti lunas", () => {
    assert.equal(classifyDuitkuResult("00"), "PAID");
    assert.equal(classifyDuitkuResult("01"), "FAILED");
    assert.equal(classifyDuitkuResult("02"), "IGNORED");
  });

  it("membentuk dan mengurai merchantOrderId", () => {
    const orderId = buildGatewayOrderId("INV/RLI/2026/12/0001", "a9f8c2");
    assert.equal(orderId, "INV-RLI-2026-12-0001-a9f8c2");
    assert.ok(orderId.length <= 50);
    assert.equal(parseInvoiceNumberFromGatewayOrderId(orderId), "INV/RLI/2026/12/0001");
    assert.equal(parseInvoiceNumberFromGatewayOrderId("RANDOM-ORDER-123"), null);
  });

  it("menolak nominal pecahan, nol, dan negatif", () => {
    assert.equal(parseGatewayAmount("4250000.00"), 4250000);
    assert.equal(parseGatewayAmount("4250000.50"), null);
    assert.equal(parseGatewayAmount("0"), null);
    assert.equal(parseGatewayAmount("-1000"), null);
  });

  it("hanya mengarahkan klien ke alamat Duitku", () => {
    assert.equal(
      isDuitkuPaymentUrl("https://app-sandbox.duitku.com/redirect_checkout?reference=A"),
      true,
    );
    for (const url of [
      "http://app.duitku.com/x",
      "https://duitku.com.jahat.test/x",
      "https://jahat.test/?a=.duitku.com",
      "",
    ]) {
      assert.equal(isDuitkuPaymentUrl(url), false, url);
    }
  });
});

test("cek status Duitku hanya menerima pelunasan dengan nominal dan referensi valid", () => {
  const paid = {
    merchantOrderId: "INV-RLI-2026-12-0001-test",
    statusCode: "00",
    amount: "1.00",
    reference: "D123",
  };
  assert.equal(duitkuStatusSchema.safeParse(paid).success, true);
  assert.equal(duitkuStatusSchema.safeParse({ ...paid, amount: "1.01" }).success, false);
  assert.equal(duitkuStatusSchema.safeParse({ ...paid, reference: "" }).success, false);
  assert.equal(duitkuStatusSchema.safeParse({ ...paid, statusCode: "99" }).success, false);
  assert.equal(
    duitkuStatusSchema.safeParse({ merchantOrderId: paid.merchantOrderId, statusCode: "01" })
      .success,
    true,
  );
});
