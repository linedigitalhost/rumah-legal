import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  canTransitionInvoice,
  defaultInvoiceDueDate,
  formatInvoiceNumber,
  invoicePeriod,
  parseWitaDueDate,
  toWitaDateInput,
  isOrderBillable,
} from "./invoice";

describe("utilitas domain invoice", () => {
  it("membuat periode WITA dan memformat nomor INV/RLI/YYYY/MM/NNNN", () => {
    // 2026-12-31 17:30 UTC sudah 2027-01-01 01:30 WITA (+08:00)
    const utcNewYear = new Date("2026-12-31T17:30:00Z");
    const period = invoicePeriod(utcNewYear);
    assert.deepEqual(period, { key: "invoice:2027-01", year: "2027", month: "01" });
    assert.equal(formatInvoiceNumber(period.year, period.month, 1), "INV/RLI/2027/01/0001");
    assert.equal(formatInvoiceNumber(period.year, period.month, 42), "INV/RLI/2027/01/0042");
  });

  it("menjaga transisi status invoice DRAFT -> ISSUED -> PAID/VOID", () => {
    assert.equal(canTransitionInvoice("DRAFT", "ISSUED"), true);
    assert.equal(canTransitionInvoice("DRAFT", "VOID"), true);
    assert.equal(canTransitionInvoice("DRAFT", "PAID"), false);
    assert.equal(canTransitionInvoice("ISSUED", "PAID"), true);
    assert.equal(canTransitionInvoice("ISSUED", "VOID"), true);
    assert.equal(canTransitionInvoice("PAID", "VOID"), false);
    assert.equal(canTransitionInvoice("VOID", "ISSUED"), false);
  });

  it("menghitung jatuh tempo 7 hari dan mengurai tanggal WITA dengan aman", () => {
    const start = new Date("2026-12-15T02:00:00Z");
    const due = defaultInvoiceDueDate(start);
    assert.equal(toWitaDateInput(due), "2026-12-22");
    assert.ok(parseWitaDueDate("2026-12-22"));
    assert.equal(parseWitaDueDate("2026-02-30"), null);
    assert.equal(parseWitaDueDate("bukan-tanggal"), null);
  });
});

describe("isOrderBillable", () => {
  it("hanya order yang sudah diajukan dan masih berjalan yang boleh ditagih", () => {
    for (const status of ["DRAFT", "REJECTED", "CANCELLED"] as const) {
      assert.equal(isOrderBillable(status), false, status);
    }
    for (const status of [
      "SUBMITTED",
      "VERIFYING",
      "NEEDS_REVISION",
      "IN_PROGRESS",
      "COMPLETED",
    ] as const) {
      assert.equal(isOrderBillable(status), true, status);
    }
  });
});
