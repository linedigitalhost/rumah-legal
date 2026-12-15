import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  bookingSlotFormSchema,
  cancelBookingSchema,
  createBookingSchema,
  formatWitaSlotRange,
  parseWitaDateTimeInput,
} from "./booking";

describe("validasi booking & waktu WITA", () => {
  it("mengurai waktu WITA (+08:00) menjadi UTC yang akurat dan menformat rentang WITA", () => {
    const start = parseWitaDateTimeInput("2026-12-20", "10:00");
    const end = parseWitaDateTimeInput("2026-12-20", "11:30");
    assert.ok(start);
    assert.ok(end);
    assert.equal(start.toISOString(), "2026-12-20T02:00:00.000Z");
    assert.equal(end.toISOString(), "2026-12-20T03:30:00.000Z");

    const range = formatWitaSlotRange(start, end);
    assert.ok(range.includes("WITA"));
    assert.ok(range.includes("10.00") || range.includes("10:00"));
    assert.equal(parseWitaDateTimeInput("2026-02-30", "10:00"), null);
  });

  it("menerima slot valid dan menolak jam selesai lebih awal dari jam mulai", () => {
    const ok = bookingSlotFormSchema.safeParse({
      kind: "CONSULTATION",
      date: "2026-12-22",
      startTime: "09:00",
      endTime: "10:00",
      locationNote: "Kantor Kayutangi / Daring",
    });
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.equal(ok.data.startAt.toISOString(), "2026-12-22T01:00:00.000Z");
      assert.equal(ok.data.endAt.toISOString(), "2026-12-22T02:00:00.000Z");
    }

    const badEnd = bookingSlotFormSchema.safeParse({
      kind: "PROPERTY_SURVEY",
      date: "2026-12-22",
      startTime: "14:00",
      endTime: "13:00",
      locationNote: "",
    });
    assert.equal(badEnd.success, false);
  });

  it("memvalidasi topik pemesanan dan alasan pembatalan", () => {
    const goodBooking = createBookingSchema.safeParse({
      topic: "Konsultasi pendirian PT Perorangan",
      notes: "",
    });
    assert.equal(goodBooking.success, true);

    const shortTopic = createBookingSchema.safeParse({ topic: "ab", notes: "" });
    assert.equal(shortTopic.success, false);

    const shortReason = cancelBookingSchema.safeParse({ reason: "abc" });
    assert.equal(shortReason.success, false);
  });
});
