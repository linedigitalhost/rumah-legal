import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  bucketMonthlyCounts,
  bucketMonthlyRevenue,
  buildWitaMonthWindow,
  normalizeOrderStatusBreakdown,
} from "./stats";

describe("statistik helper", () => {
  it("membangun jendela 6 bulan terakhir WITA beserta batas UTC", () => {
    // 2026-12-31 18:00 UTC == 2027-01-01 02:00 WITA!
    const witaJan = buildWitaMonthWindow(new Date("2026-12-31T18:00:00Z"), 6);
    assert.equal(witaJan.months.length, 6);
    assert.deepEqual(
      witaJan.months.map((m) => m.monthKey),
      ["2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01"],
    );
  });

  it("mengisi bulan kosong dengan nol untuk pendapatan PAID dan lead", () => {
    const { months } = buildWitaMonthWindow(new Date("2026-12-15T03:00:00Z"), 4);
    assert.deepEqual(
      months.map((m) => m.monthKey),
      ["2026-09", "2026-10", "2026-11", "2026-12"],
    );

    const rev = bucketMonthlyRevenue(months, [
      { monthKey: "2026-12", revenue: BigInt(7000000), invoiceCount: BigInt(2) },
    ]);
    assert.deepEqual(
      rev.map((r) => [r.monthKey, r.revenue, r.invoiceCount]),
      [
        ["2026-09", 0, 0],
        ["2026-10", 0, 0],
        ["2026-11", 0, 0],
        ["2026-12", 7000000, 2],
      ],
    );

    const leads = bucketMonthlyCounts(months, [
      { monthKey: "2026-10", count: BigInt(5) },
      { monthKey: "2026-12", count: BigInt(3) },
    ]);
    assert.deepEqual(
      leads.map((l) => [l.monthKey, l.count]),
      [
        ["2026-09", 0],
        ["2026-10", 5],
        ["2026-11", 0],
        ["2026-12", 3],
      ],
    );
  });

  it("menormalkan seluruh status order dan menghitung persentase dengan aman", () => {
    const res = normalizeOrderStatusBreakdown([
      { status: "SUBMITTED", count: 3 },
      { status: "COMPLETED", count: 1 },
    ]);
    assert.equal(res.total, 4);
    assert.equal(res.items.length, 8);
    assert.equal(res.items.find((i) => i.status === "SUBMITTED")?.percent, 75);
    assert.equal(res.items.find((i) => i.status === "COMPLETED")?.percent, 25);
    assert.equal(res.items.find((i) => i.status === "DRAFT")?.count, 0);

    const empty = normalizeOrderStatusBreakdown([]);
    assert.equal(empty.total, 0);
    assert.ok(empty.items.every((i) => i.percent === 0));
  });
});
