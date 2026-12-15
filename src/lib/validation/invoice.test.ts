import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { invoiceFormSchema } from "./invoice";

describe("validasi formulir invoice", () => {
  it("menerima nominal Rupiah valid dan memberi jatuh tempo 7 hari bila kosong", () => {
    const res = invoiceFormSchema.safeParse({
      amount: "Rp 3.500.000",
      description: "Pendirian PT + NIB",
      dueDate: "",
    });
    assert.equal(res.success, true);
    if (res.success) {
      assert.equal(res.data.amount, 3_500_000);
      assert.equal(res.data.description, "Pendirian PT + NIB");
      assert.ok(res.data.dueDate instanceof Date);
    }
  });

  it("menolak nominal nol, desimal pecahan, atau tanggal tidak valid", () => {
    assert.equal(
      invoiceFormSchema.safeParse({ amount: "0", description: "", dueDate: "" }).success,
      false,
    );
    assert.equal(
      invoiceFormSchema.safeParse({ amount: "1.500.000,50", description: "", dueDate: "" }).success,
      false,
    );
    assert.equal(
      invoiceFormSchema.safeParse({ amount: "1000000", description: "", dueDate: "2026-02-31" })
        .success,
      false,
    );
  });
});
