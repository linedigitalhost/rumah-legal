import { z } from "zod";

import { clampPage } from "@/lib/pagination";
import { isValidRecordId } from "@/lib/validation/id";

export const PROPERTY_LISTING_TYPES = ["SALE", "RENT"] as const;
export const PROPERTY_TYPES = [
  "HOUSE",
  "LAND",
  "SHOP_HOUSE",
  "APARTMENT",
  "WAREHOUSE",
  "OFFICE",
  "OTHER",
] as const;
export const PROPERTY_STATUSES = ["AVAILABLE", "RESERVED", "SOLD", "RENTED"] as const;

export const PROPERTY_LIMITS = {
  titleMax: 180,
  slugMax: 120,
  descriptionMax: 8000,
  priceMax: BigInt("1000000000000000"),
  pricePeriodMax: 30,
  cityMax: 80,
  districtMax: 80,
  addressMax: 300,
  certificateMax: 40,
  areaMax: 1_000_000,
  roomsMax: 100,
  galleryAltMax: 160,
  galleryMaxImages: 20,
  sortOrderMax: 999,
} as const;

const slugField = z
  .string()
  .trim()
  .min(2, "Slug minimal 2 karakter.")
  .max(PROPERTY_LIMITS.slugMax, `Slug maksimal ${PROPERTY_LIMITS.slugMax} karakter.`)
  .transform((v) => v.toLowerCase())
  .pipe(
    z
      .string()
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).",
      ),
  );

const optionalTrimmed = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter.`)
    .transform((v) => (v === "" ? null : v));

function optionalInt(max: number, label: string) {
  return z
    .string()
    .trim()
    .transform((raw, ctx) => {
      if (raw === "") return null;
      if (!/^\d+$/.test(raw)) {
        ctx.addIssue({ code: "custom", message: `${label} harus berupa angka bulat positif.` });
        return z.NEVER;
      }
      const n = Number.parseInt(raw, 10);
      if (!Number.isSafeInteger(n) || n > max) {
        ctx.addIssue({ code: "custom", message: `${label} maksimal ${max}.` });
        return z.NEVER;
      }
      return n;
    });
}

function optionalCoord(min: number, max: number, label: string) {
  return z
    .string()
    .trim()
    .transform((raw, ctx) => {
      if (raw === "") return null;
      const n = Number(raw);
      if (!Number.isFinite(n) || n < min || n > max) {
        ctx.addIssue({
          code: "custom",
          message: `${label} harus berada di antara ${min} dan ${max}.`,
        });
        return z.NEVER;
      }
      return n;
    });
}

export const propertySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, "Judul properti minimal 5 karakter.")
      .max(
        PROPERTY_LIMITS.titleMax,
        `Judul properti maksimal ${PROPERTY_LIMITS.titleMax} karakter.`,
      ),
    slug: slugField,
    description: z
      .string()
      .trim()
      .min(20, "Deskripsi properti minimal 20 karakter.")
      .max(
        PROPERTY_LIMITS.descriptionMax,
        `Deskripsi properti maksimal ${PROPERTY_LIMITS.descriptionMax} karakter.`,
      ),
    listingType: z.enum(PROPERTY_LISTING_TYPES, { error: "Jenis penawaran tidak valid." }),
    propertyType: z.enum(PROPERTY_TYPES, { error: "Tipe properti tidak valid." }),
    status: z.enum(PROPERTY_STATUSES, { error: "Status properti tidak valid." }),
    price: z
      .string()
      .trim()
      .transform((raw, ctx) => {
        const digits = raw.replace(/[.\s,]/g, "");
        if (!/^\d+$/.test(digits)) {
          ctx.addIssue({ code: "custom", message: "Harga harus berupa angka bulat Rupiah." });
          return z.NEVER;
        }
        const amount = BigInt(digits);
        if (amount <= BigInt(0) || amount > PROPERTY_LIMITS.priceMax) {
          ctx.addIssue({ code: "custom", message: "Harga harus lebih dari 0 dan wajar." });
          return z.NEVER;
        }
        return amount;
      }),
    pricePeriod: optionalTrimmed(PROPERTY_LIMITS.pricePeriodMax, "Periode sewa"),
    city: z
      .string()
      .trim()
      .min(2, "Kota/Kabupaten wajib diisi.")
      .max(PROPERTY_LIMITS.cityMax, `Kota/Kabupaten maksimal ${PROPERTY_LIMITS.cityMax} karakter.`),
    district: optionalTrimmed(PROPERTY_LIMITS.districtMax, "Kecamatan"),
    address: optionalTrimmed(PROPERTY_LIMITS.addressMax, "Alamat internal"),
    landAreaM2: optionalInt(PROPERTY_LIMITS.areaMax, "Luas tanah (m²)"),
    buildingAreaM2: optionalInt(PROPERTY_LIMITS.areaMax, "Luas bangunan (m²)"),
    bedrooms: optionalInt(PROPERTY_LIMITS.roomsMax, "Kamar tidur"),
    bathrooms: optionalInt(PROPERTY_LIMITS.roomsMax, "Kamar mandi"),
    certificate: optionalTrimmed(PROPERTY_LIMITS.certificateMax, "Jenis sertifikat"),
    latitude: optionalCoord(-90, 90, "Latitude"),
    longitude: optionalCoord(-180, 180, "Longitude"),
    isFeatured: z.string().transform((v) => v === "on"),
  })
  .transform((data) => ({
    ...data,
    pricePeriod: data.listingType === "RENT" ? (data.pricePeriod ?? "tahun") : null,
  }));

export const propertyImageCreateSchema = z.object({
  fileId: z.string().trim().refine(isValidRecordId, "ID gambar tidak valid."),
  alt: optionalTrimmed(PROPERTY_LIMITS.galleryAltMax, "Teks alternatif"),
});

export const propertyImageUpdateSchema = z.object({
  alt: optionalTrimmed(PROPERTY_LIMITS.galleryAltMax, "Teks alternatif"),
  sortOrder: z
    .string()
    .trim()
    .transform((raw, ctx) => {
      if (!/^\d+$/.test(raw)) {
        ctx.addIssue({ code: "custom", message: "Urutan harus berupa angka bulat 0 atau lebih." });
        return z.NEVER;
      }
      const n = Number.parseInt(raw, 10);
      if (n < 0 || n > PROPERTY_LIMITS.sortOrderMax) {
        ctx.addIssue({
          code: "custom",
          message: `Urutan maksimal ${PROPERTY_LIMITS.sortOrderMax}.`,
        });
        return z.NEVER;
      }
      return n;
    }),
});

export type PropertyInput = z.output<typeof propertySchema>;
export type PropertyImageCreateInput = z.output<typeof propertyImageCreateSchema>;
export type PropertyImageUpdateInput = z.output<typeof propertyImageUpdateSchema>;

const optionalPriceParam = z
  .string()
  .trim()
  .transform((raw) => {
    const digits = raw.replace(/[.\s,]/g, "");
    if (!/^\d+$/.test(digits)) return null;
    const val = BigInt(digits);
    if (val < BigInt(0) || val > PROPERTY_LIMITS.priceMax) return null;
    return val;
  })
  .catch(null);

export const publicPropertyQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  kota: z.string().trim().max(PROPERTY_LIMITS.cityMax).catch(""),
  jenis: z.enum(PROPERTY_LISTING_TYPES).or(z.literal("")).catch(""),
  tipe: z.enum(PROPERTY_TYPES).or(z.literal("")).catch(""),
  hargaMin: optionalPriceParam,
  hargaMax: optionalPriceParam,
  halaman: z.coerce
    .number()
    .transform((n) => clampPage(n))
    .catch(1),
});

export type PublicPropertyQuery = z.output<typeof publicPropertyQuerySchema>;
