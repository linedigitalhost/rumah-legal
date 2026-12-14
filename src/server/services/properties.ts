import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { Prisma } from "@/generated/prisma/client";
import { PROPERTIES_TAG } from "@/lib/cache-tags";
import { bigintToString } from "@/lib/money";
import { clampPage } from "@/lib/pagination";
import type { PublicPropertyQuery } from "@/lib/validation/property";
import { db } from "@/server/db";

// Listing properti publik (P-07).
// Privasi wajib: `address`, `latitude`, dan `longitude` TIDAK PERNAH diambil untuk publik;
// hanya menampilkan `city` dan `district`. Harga BigInt diubah ke string sebelum dikirim ke client/cache.

const PAGE_SIZE = 9;

export async function listPublicPropertyCities() {
  "use cache";
  cacheTag(PROPERTIES_TAG);
  cacheLife("hours");

  const rows = await db.property.findMany({
    where: { isPublished: true },
    distinct: ["city"],
    orderBy: { city: "asc" },
    select: { city: true },
  });
  return rows.map((r) => r.city);
}

export async function listPublishedProperties(
  query: Partial<PublicPropertyQuery> = {},
  pageSize = PAGE_SIZE,
) {
  "use cache";
  cacheTag(PROPERTIES_TAG);
  cacheLife("hours");

  const safeSize = Math.min(Math.max(pageSize, 1), 24);
  const priceFilter: Prisma.BigIntFilter = {
    ...(query.hargaMin !== null && query.hargaMin !== undefined ? { gte: query.hargaMin } : {}),
    ...(query.hargaMax !== null && query.hargaMax !== undefined ? { lte: query.hargaMax } : {}),
  };

  const where: Prisma.PropertyWhereInput = {
    isPublished: true,
    ...(query.kota ? { city: { contains: query.kota, mode: "insensitive" } } : {}),
    ...(query.jenis ? { listingType: query.jenis } : {}),
    ...(query.tipe ? { propertyType: query.tipe } : {}),
    ...(Object.keys(priceFilter).length > 0 ? { price: priceFilter } : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q, mode: "insensitive" } },
            { city: { contains: query.q, mode: "insensitive" } },
            { district: { contains: query.q, mode: "insensitive" } },
            { description: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const total = await db.property.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / safeSize));
  const page = Math.min(clampPage(query.halaman), totalPages);
  const skip = (page - 1) * safeSize;

  const rows = await db.property.findMany({
    where,
    orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }],
    skip,
    take: safeSize,
    select: {
      id: true,
      slug: true,
      title: true,
      listingType: true,
      propertyType: true,
      status: true,
      price: true,
      pricePeriod: true,
      city: true,
      district: true,
      landAreaM2: true,
      buildingAreaM2: true,
      bedrooms: true,
      bathrooms: true,
      certificate: true,
      isFeatured: true,
      updatedAt: true,
      images: {
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        take: 1,
        select: { id: true, fileId: true, alt: true },
      },
    },
  });

  return {
    items: rows.map((row) => ({
      ...row,
      price: bigintToString(row.price),
    })),
    total,
    page,
    totalPages,
  };
}

export async function getPublishedPropertyBySlug(slug: string) {
  "use cache";
  cacheTag(PROPERTIES_TAG);
  cacheLife("hours");

  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug || cleanSlug.length > 160) return null;

  const row = await db.property.findFirst({
    where: {
      slug: cleanSlug,
      isPublished: true,
    },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      listingType: true,
      propertyType: true,
      status: true,
      price: true,
      pricePeriod: true,
      city: true,
      district: true,
      landAreaM2: true,
      buildingAreaM2: true,
      bedrooms: true,
      bathrooms: true,
      certificate: true,
      isFeatured: true,
      updatedAt: true,
      images: {
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        select: { id: true, fileId: true, alt: true, sortOrder: true },
      },
    },
  });

  if (!row) return null;
  return {
    ...row,
    price: bigintToString(row.price),
  };
}

export async function listPublishedPropertySlugsForSitemap() {
  "use cache";
  cacheTag(PROPERTIES_TAG);
  cacheLife("hours");

  return db.property.findMany({
    where: { isPublished: true },
    orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }],
    select: { slug: true, updatedAt: true },
  });
}
