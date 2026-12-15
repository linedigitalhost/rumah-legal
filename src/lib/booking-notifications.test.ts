import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildBookingNotification } from "./booking-notifications";

describe("email notifikasi booking", () => {
  it("menformat konfirmasi & pembatalan dengan waktu WITA dan escaping HTML", () => {
    const startAt = new Date("2026-12-20T02:00:00.000Z"); // 10:00 WITA
    const endAt = new Date("2026-12-20T03:00:00.000Z"); // 11:00 WITA

    const confirmed = buildBookingNotification({
      type: "CLIENT_CONFIRMED",
      recipientName: "Siti Aminah",
      clientName: "Siti Aminah",
      kind: "CONSULTATION",
      startAt,
      endAt,
      locationNote: "Kantor Kayutangi",
      topic: "Pendirian CV <script>",
      portalUrl: "http://localhost:3100/akun/booking",
    });
    assert.ok(confirmed.subject.includes("WITA"));
    assert.ok(confirmed.text.includes("Pendirian CV <script>"));
    assert.ok(!confirmed.html.includes("<script>Pendirian"));
    assert.ok(confirmed.html.includes("Pendirian CV &lt;script&gt;"));

    const cancelled = buildBookingNotification({
      type: "CANCELLED_BY_ADMIN",
      recipientName: "Siti Aminah",
      clientName: "Siti Aminah",
      kind: "PROPERTY_SURVEY",
      startAt,
      endAt,
      locationNote: null,
      topic: "Survei Ruko",
      reason: "Konsultan berhalangan mendadak",
      portalUrl: "http://localhost:3100/akun/booking",
    });
    assert.ok(cancelled.text.includes("Konsultan berhalangan mendadak"));
    assert.ok(cancelled.subject.includes("Survei Properti"));
  });
});
