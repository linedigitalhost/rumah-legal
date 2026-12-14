import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { articleCategorySchema, articleSchema } from "./article";

describe("validasi skema artikel & kategori", () => {
  it("menerima artikel valid dan menghasilkan contentHtml tersanitasi", () => {
    const parsed = articleSchema.safeParse({
      title: "Panduan Pendirian PT Perorangan 2026",
      slug: "panduan-pt-perorangan-2026",
      categoryId: "",
      excerpt: "Langkah resmi menyiapkan dokumen pendirian PT Perorangan untuk UMKM.",
      coverImageId: "",
      contentJson: JSON.stringify({
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Persiapkan KTP, NPWP, dan alamat domisili usaha." }],
          },
        ],
      }),
      seoTitle: "",
      seoDescription: "",
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.categoryId, null);
      assert.equal(parsed.data.coverImageId, null);
      assert.ok(parsed.data.contentHtml.includes("<p>Persiapkan KTP"));
    }
  });

  it("menolak isi artikel terlalu pendek atau JSON rusak", () => {
    const tooShort = articleSchema.safeParse({
      title: "Artikel Singkat",
      slug: "artikel-singkat",
      categoryId: "",
      excerpt: "Ringkasan artikel yang memadai untuk validasi.",
      coverImageId: "",
      contentJson: JSON.stringify({
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Pendek" }] }],
      }),
      seoTitle: "",
      seoDescription: "",
    });
    assert.equal(tooShort.success, false);

    const badJson = articleSchema.safeParse({
      title: "Artikel Rusak",
      slug: "artikel-rusak",
      categoryId: "",
      excerpt: "Ringkasan artikel yang memadai untuk validasi.",
      coverImageId: "",
      contentJson: "bukan-json",
      seoTitle: "",
      seoDescription: "",
    });
    assert.equal(badJson.success, false);
  });

  it("validasi kategori menormalkan slug huruf kecil", () => {
    const parsed = articleCategorySchema.safeParse({
      name: "Hukum Bisnis",
      slug: "Hukum-Bisnis",
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.slug, "hukum-bisnis");
    }
  });
});
