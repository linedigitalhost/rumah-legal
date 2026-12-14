import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { orderStatusLookupSchema } from "./order-status-lookup";

describe("orderStatusLookupSchema", () => {
  it("menormalkan huruf kecil dan spasi menjadi kode order uppercase", () => {
    const parsed = orderStatusLookupSchema.safeParse({ code: "  rli-2612-7kq3mx9p  " });
    assert.equal(parsed.success, true);
    if (parsed.success) assert.equal(parsed.data.code, "RLI-2612-7KQ3MX9P");
  });

  it("menolak format kode order yang tidak sesuai pola RLI-YYMM-XXXXXXXX", () => {
    for (const bad of [
      "",
      "RLI-123",
      "RLI-2612-0001",
      "ABC-2612-0001",
      "RLI-2612-7KQ3MX9P; DROP TABLE",
    ]) {
      const parsed = orderStatusLookupSchema.safeParse({ code: bad });
      assert.equal(parsed.success, false);
    }
  });
});
