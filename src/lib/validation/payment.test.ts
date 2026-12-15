import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { bankAccountFormSchema, maskAccountNumber, paymentRejectionSchema } from "./payment";

describe("validasi rekening bank & penolakan bukti bayar", () => {
  it("menerima rekening valid dan menyamarkan nomor untuk audit", () => {
    const res = bankAccountFormSchema.safeParse({
      bankName: "Bank Kalsel",
      accountNumber: "001 2345 67890",
      accountHolder: "PT Rumah Legal Indonesia",
      branch: "KC Banjarmasin",
      isActive: "on",
    });
    assert.equal(res.success, true);
    if (res.success) {
      assert.equal(res.data.isActive, true);
      assert.equal(maskAccountNumber(res.data.accountNumber), "****7890");
    }
  });

  it("menolak nomor rekening mengandung huruf atau alasan penolakan terlalu pendek", () => {
    assert.equal(
      bankAccountFormSchema.safeParse({
        bankName: "BCA",
        accountNumber: "ABC-12345",
        accountHolder: "PT Test",
        branch: "",
        isActive: "",
      }).success,
      false,
    );
    assert.equal(paymentRejectionSchema.safeParse({ reason: "No" }).success, false);
    assert.equal(
      paymentRejectionSchema.safeParse({ reason: "Nominal bukti transfer kurang dari tagihan." })
        .success,
      true,
    );
  });
});
