import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildOrderFormSchema,
  type FormFieldDef,
  orderFormFieldErrors,
  parseFormSchema,
  toFormInputValues,
} from "./order-form";

const sampleFields: FormFieldDef[] = [
  { name: "brandName", label: "Nama merek", type: "text", required: true },
  { name: "notes", label: "Catatan tambahan", type: "textarea", required: false },
  { name: "taxYear", label: "Tahun pajak", type: "number", required: true },
  {
    name: "certificateType",
    label: "Jenis sertifikat",
    type: "select",
    required: true,
    options: ["SHM", "HGB", "Lainnya"],
  },
  { name: "preferredDate", label: "Tanggal yang diinginkan", type: "date", required: false },
];

describe("parseFormSchema", () => {
  it("mengurai definisi form yang valid", () => {
    const parsed = parseFormSchema(sampleFields);
    assert.equal(parsed.length, 5);
    assert.equal(parsed[0]?.name, "brandName");
  });

  it("mengembalikan array kosong untuk data formSchema rusak", () => {
    assert.deepEqual(parseFormSchema(null), []);
    assert.deepEqual(parseFormSchema("bukan-array"), []);
    assert.deepEqual(parseFormSchema([{ name: "123", label: "Salah", type: "unknown" }]), []);
  });
});

describe("buildOrderFormSchema", () => {
  const schema = buildOrderFormSchema(sampleFields);

  it("menerima seluruh tipe field valid dan membuang key di luar skema", () => {
    const result = schema.safeParse({
      brandName: "  Rumah Legal ",
      notes: "",
      taxYear: "2026",
      certificateType: "SHM",
      preferredDate: "2026-12-20",
      injectedField: "harus dibuang",
    });

    assert.equal(result.success, true);
    if (result.success) {
      assert.deepEqual(result.data, {
        brandName: "Rumah Legal",
        taxYear: 2026,
        certificateType: "SHM",
        preferredDate: "2026-12-20",
      });
      assert.equal("injectedField" in result.data, false);
    }
  });

  it("menolak field wajib kosong, opsi select tak dikenal, tanggal invalid, dan angka negatif", () => {
    const result = schema.safeParse({
      brandName: "  ",
      notes: "Opsional oke",
      taxYear: "-5",
      certificateType: "PALSU",
      preferredDate: "2026-02-31",
    });

    assert.equal(result.success, false);
    if (!result.success) {
      const errors = orderFormFieldErrors(result.error);
      assert.ok(errors.brandName);
      assert.ok(errors.taxYear);
      assert.ok(errors.certificateType);
      assert.ok(errors.preferredDate);
      assert.equal(errors.notes, undefined);
    }
  });

  it("mengizinkan tanggal opsional kosong dan angka 0 saat diizinkan", () => {
    const result = schema.safeParse({
      brandName: "PT Contoh",
      notes: "",
      taxYear: "0",
      certificateType: "HGB",
      preferredDate: "",
    });
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.taxYear, 0);
      assert.equal(result.data.preferredDate, undefined);
    }
  });

  it("menerima field opsional yang tidak dikirim (undefined dari formData JSON)", () => {
    const result = schema.safeParse({
      brandName: "PT Lengkap",
      taxYear: "2026",
      certificateType: "SHM",
    });
    assert.equal(result.success, true);
    if (result.success) {
      assert.deepEqual(result.data, {
        brandName: "PT Lengkap",
        taxYear: 2026,
        certificateType: "SHM",
      });
    }
  });

  it("menangani formSchema kosong", () => {
    const emptySchema = buildOrderFormSchema([]);
    const result = emptySchema.safeParse({ extra: "ignored" });
    assert.equal(result.success, true);
    if (result.success) assert.deepEqual(result.data, {});
  });
});

describe("toFormInputValues", () => {
  it("mengubah formData JSON menjadi string input per field", () => {
    const values = toFormInputValues(
      { brandName: "Merek A", taxYear: 2026, ignored: "tidak tampil" },
      sampleFields,
    );
    assert.deepEqual(values, { brandName: "Merek A", taxYear: "2026" });
  });
});
