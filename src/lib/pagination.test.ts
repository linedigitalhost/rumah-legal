import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { clampPage } from "./pagination";

describe("clampPage", () => {
  it("membatasi nomor halaman dari URL", () => {
    assert.equal(clampPage(undefined), 1);
    assert.equal(clampPage(-3), 1);
    assert.equal(clampPage(2.9), 2);
    assert.equal(clampPage(Number.NaN), 1);
    assert.equal(clampPage(1e20), 10_000);
  });
});
