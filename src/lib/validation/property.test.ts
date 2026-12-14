import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { propertyImageCreateSchema, propertySchema, publicPropertyQuerySchema } from "./property";

describe("validasi skema properti", () => {
  it("mengurai harga BigInt miliaran dengan benar dan menormalkan periode sewa", () => {
    const parsed = propertySchema.safeParse({
      title: "Ruko 3 Lantai Strategis Kayutangi",
      slug: "ruko-3-lantai-kayutangi",
      description: "Bangunan komersial siap pakai di kawasan bisnis Banjarmasin Utara.",
      listingType: "SALE",
      propertyType: "SHOP_HOUSE",
      status: "AVAILABLE",
      price: "4500000000",
      pricePeriod: "tahun",
      city: "Banjarmasin",
      district: "Banjarmasin Utara",
      address: "Jl. Brigjen H. Hasan Basri No. 99",
      landAreaM2: "180",
      buildingAreaM2: "360",
      bedrooms: "",
      bathrooms: "3",
      certificate: "SHM",
      latitude: "-3.2981",
      longitude: "114.5882",
      isFeatured: "on",
    });

    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.price, BigInt("4500000000"));
      // Properti dijual tidak menyisakan pricePeriod
      assert.equal(parsed.data.pricePeriod, null);
      assert.equal(parsed.data.bedrooms, null);
      assert.equal(parsed.data.bathrooms, 3);
      assert.equal(parsed.data.isFeatured, true);
    }
  });

  it("menolak harga nol/negatif dan koordinat di luar rentang", () => {
    const parsed = propertySchema.safeParse({
      title: "Tanah Kavling Banjarbaru",
      slug: "tanah-kavling-banjarbaru",
      description: "Tanah matang siap bangun dekat akses bandara Syamsudin Noor.",
      listingType: "RENT",
      propertyType: "LAND",
      status: "AVAILABLE",
      price: "0",
      pricePeriod: "",
      city: "Banjarbaru",
      district: "",
      address: "",
      landAreaM2: "500",
      buildingAreaM2: "",
      bedrooms: "",
      bathrooms: "",
      certificate: "SHM",
      latitude: "120",
      longitude: "114.8",
      isFeatured: "",
    });
    assert.equal(parsed.success, false);
  });

  it("validasi gambar galeri menolak fileId kosong atau berspasi", () => {
    assert.equal(propertyImageCreateSchema.safeParse({ fileId: "", alt: "Depan" }).success, false);
    assert.equal(
      propertyImageCreateSchema.safeParse({ fileId: "clxyz123456", alt: "Tampak depan" }).success,
      true,
    );
  });

  it("validasi filter publik menangani angka besar dan parameter acak dengan aman", () => {
    const parsed = publicPropertyQuerySchema.parse({
      q: "  ruko kayutangi ",
      kota: "Banjarmasin",
      jenis: "SALE",
      tipe: "INVALID_TYPE",
      hargaMin: "1000000000",
      hargaMax: "bukan-angka",
      halaman: "9999999",
    });
    assert.equal(parsed.q, "ruko kayutangi");
    assert.equal(parsed.kota, "Banjarmasin");
    assert.equal(parsed.jenis, "SALE");
    assert.equal(parsed.tipe, "");
    assert.equal(parsed.hargaMin, BigInt("1000000000"));
    assert.equal(parsed.hargaMax, null);
    assert.equal(parsed.halaman, 10_000);
  });
});
