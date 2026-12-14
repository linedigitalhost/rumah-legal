import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { faqSchema, teamMemberSchema, testimonialSchema } from "./content";

describe("validasi skema konten (testimoni, tim, FAQ)", () => {
  it("menerima testimoni valid dan menormalkan bidang opsional", () => {
    const parsed = testimonialSchema.safeParse({
      clientName: "Bapak Hendra Wijaya",
      clientRole: "",
      quote: "Pendampingan pendirian PT dan pengurusan NIB berjalan sangat tertib.",
      rating: "5",
      photoId: "",
      sortOrder: "1",
      isActive: "on",
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.rating, 5);
      assert.equal(parsed.data.clientRole, null);
      assert.equal(parsed.data.isActive, true);
    }
  });

  it("menolak rating di luar 1..5 dan kutipan terlalu pendek", () => {
    const parsed = testimonialSchema.safeParse({
      clientName: "Anonim",
      clientRole: "",
      quote: "Bagus.",
      rating: "9",
      photoId: "",
      sortOrder: "0",
      isActive: "",
    });
    assert.equal(parsed.success, false);
  });

  it("menerima anggota tim dan FAQ markdown", () => {
    assert.equal(
      teamMemberSchema.safeParse({
        name: "Siti Aminah, S.H.",
        position: "Konsultan Hukum",
        bio: "Berpengalaman mendampingi pendirian badan usaha.",
        photoId: "",
        sortOrder: "",
        isActive: "on",
      }).success,
      true,
    );
    assert.equal(
      faqSchema.safeParse({
        question: "Berapa lama estimasi pendirian PT?",
        answer: "- Penyiapan akta\n- Pengesahan Kemenkumham",
        categoryId: "",
        sortOrder: "2",
        isActive: "on",
      }).success,
      true,
    );
  });
});
