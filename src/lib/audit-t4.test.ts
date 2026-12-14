import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hasUnverifiedMarker } from "./article-nodes";
import { publicImageUrl, thumbnailKey } from "./files";
import { parseRupiahInput } from "./money";
import { stripMarkdown } from "./plain-text";

describe("isian Rupiah", () => {
  it("menerima pemisah ribuan dan akhiran ,00 tanpa mengalikan harga", () => {
    assert.equal(parseRupiahInput("1.500.000,00"), BigInt(1500000));
    assert.equal(parseRupiahInput("Rp 1.500.000,-"), BigInt(1500000));
    assert.equal(parseRupiahInput("4,500,000,000"), BigInt(4500000000));
    assert.equal(parseRupiahInput("750000000"), BigInt(750000000));
  });

  it("menolak pecahan dan teks", () => {
    for (const raw of ["1.500.000,50", "1,5", "1.5", "-5", "15jt", ""]) {
      assert.equal(parseRupiahInput(raw), null, raw);
    }
  });
});

describe("konten publik", () => {
  it("mengenali catatan yang belum diverifikasi", () => {
    assert.ok(hasUnverifiedMarker("Isi. [Perlu verifikasi sebelum terbit: tarif]"));
    assert.equal(hasUnverifiedMarker("Kami memverifikasi dokumen."), false);
  });

  it("membuang penanda markdown dan membentuk alamat gambar kecil", () => {
    assert.equal(stripMarkdown("## Judul\n- **Satu**\n- Dua"), "Judul Satu Dua");
    assert.equal(thumbnailKey("public/2026/12/a.webp"), "public/2026/12/a-w640.webp");
    assert.equal(publicImageUrl("abc", "thumb"), "/api/files/abc?w=640");
  });
});
