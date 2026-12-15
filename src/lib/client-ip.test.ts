import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { clientIp } from "./client-ip";

describe("clientIp", () => {
  it("memakai cf-connecting-ip", () => {
    const h = new Headers({ "cf-connecting-ip": "203.0.113.7" });
    assert.equal(clientIp(h), "203.0.113.7");
  });

  it("mengabaikan x-forwarded-for yang dipalsukan klien", () => {
    const h = new Headers({ "x-forwarded-for": "198.51.100.1, 10.0.0.1" });
    assert.equal(clientIp(h), "unknown");
  });

  it("mengabaikan x-real-ip", () => {
    const h = new Headers({ "x-real-ip": "198.51.100.2" });
    assert.equal(clientIp(h), "unknown");
  });

  it("cf-connecting-ip menang bila header lain juga ada", () => {
    const h = new Headers({
      "cf-connecting-ip": "203.0.113.7",
      "x-forwarded-for": "198.51.100.1",
    });
    assert.equal(clientIp(h), "203.0.113.7");
  });

  it("mengembalikan unknown bila tidak ada header", () => {
    assert.equal(clientIp(new Headers()), "unknown");
  });

  it("membuang spasi di sekitar nilai", () => {
    const h = new Headers({ "cf-connecting-ip": "  203.0.113.7  " });
    assert.equal(clientIp(h), "203.0.113.7");
  });
});
