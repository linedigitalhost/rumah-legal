import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { orderStatusLookupSchema } from "./order-status-lookup";

describe("orderStatusLookupSchema", () => {
  it("menormalkan huruf kecil dan spasi menjadi kode order uppercase", () => {
    const parsed = orderStatusLookupSchema.safeParse({ code: "  rli-2612-0001  " });
    assert.equal(parsed.success, true);
    if (parsed.success) assert.equal(parsed.data.code, "RLI-2612-0001");
  });

  it("menolak format kode order yang tidak sesuai pola RLI-YYMM-NNNN", () => {
    for (const bad of ["", "RLI-123", "ABC-2612-0001", "RLI-2612-0001; DROP TABLE"]) {
      const parsed = orderStatusLookupSchema.safeParse({ code: bad });
      assert.equal(parsed.success, false);
    }
  });
});
