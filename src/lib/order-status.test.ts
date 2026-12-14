import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { generateOrderCode, ORDER_CODE_PATTERN, orderPeriod } from "./order-code";
import { availableTransitions, ORDER_STATUSES, type OrderActor, TRANSITIONS } from "./order-status";

const order = { clientId: "klien", assigneeId: "staf" };
const actors: Record<string, OrderActor> = {
  owner: { id: "klien", role: "CLIENT" },
  stranger: { id: "lain", role: "CLIENT" },
  assigned: { id: "staf", role: "STAFF" },
  otherStaff: { id: "staf2", role: "STAFF" },
  admin: { id: "admin", role: "ADMIN" },
  director: { id: "direktur", role: "DIRECTOR" },
};

const targets = (who: keyof typeof actors, status: (typeof ORDER_STATUSES)[number]) =>
  availableTransitions(actors[who]!, { ...order, status }).map((rule) => rule.to);

describe("alur status order", () => {
  it("klien pemilik: ajukan, kirim perbaikan, batalkan", () => {
    assert.deepEqual(targets("owner", "DRAFT"), ["SUBMITTED", "CANCELLED"]);
    assert.deepEqual(targets("owner", "SUBMITTED"), ["CANCELLED"]);
    assert.deepEqual(targets("owner", "NEEDS_REVISION"), ["VERIFYING"]);
    assert.deepEqual(targets("owner", "VERIFYING"), []);
  });

  it("staf yang ditugaskan memproses, tetapi tidak menolak atau membatalkan", () => {
    assert.deepEqual(targets("assigned", "SUBMITTED"), ["VERIFYING"]);
    assert.deepEqual(targets("assigned", "VERIFYING"), ["NEEDS_REVISION", "IN_PROGRESS"]);
    assert.deepEqual(targets("assigned", "IN_PROGRESS"), ["COMPLETED"]);
  });

  it("admin boleh menolak, tetapi tidak mengajukan atas nama klien", () => {
    assert.deepEqual(targets("admin", "SUBMITTED"), ["VERIFYING", "REJECTED", "CANCELLED"]);
    assert.deepEqual(targets("admin", "DRAFT"), ["CANCELLED"]);
    assert.deepEqual(targets("admin", "NEEDS_REVISION"), []);
  });

  it("klien lain, staf lain, dan direktur tidak bisa mengubah apa pun", () => {
    for (const who of ["stranger", "otherStaff", "director"]) {
      for (const status of ORDER_STATUSES) assert.deepEqual(targets(who, status), []);
    }
  });

  it("status akhir tidak punya lanjutan", () => {
    for (const from of ["COMPLETED", "REJECTED", "CANCELLED"]) {
      assert.equal(
        TRANSITIONS.some((rule) => rule.from === from),
        false,
      );
    }
  });
});

describe("kode order", () => {
  it("bulan mengikuti WITA", () => {
    assert.equal(orderPeriod(new Date("2026-11-30T16:30:00Z")), "2612");
    assert.equal(orderPeriod(new Date("2026-11-30T15:30:00Z")), "2611");
  });

  it("akhiran acak sesuai pola dan tidak berulang", () => {
    const codes = Array.from({ length: 1000 }, () => generateOrderCode("2612"));
    for (const code of codes) assert.match(code, ORDER_CODE_PATTERN);
    assert.equal(new Set(codes).size, codes.length);
  });
});
