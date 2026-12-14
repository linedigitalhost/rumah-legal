import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/server/db";

// Katalog layanan publik (kategori → paket → syarat dokumen).
// Hanya data aktif yang dibaca; data di-cache dan diberi tag CATALOG_TAG.
// Admin (Tahap 2) memanggil `updateTag(CATALOG_TAG)` setelah mengubah layanan.
//
// Catatan build: fungsi ini TIDAK boleh dipanggil saat prerender (tidak ada database saat
// `next build` di CI/Docker). Komponen pemanggil wajib `await connection()` lebih dulu dan
// berada di dalam <Suspense>.

export const CATALOG_TAG = "catalog";

export async function listCategories() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  return db.serviceCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      slug: true,
      name: true,
      summary: true,
      icon: true,
      packages: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        select: { slug: true, name: true },
      },
    },
  });
}

export async function getCategory(slug: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  return db.serviceCategory.findFirst({
    where: { slug, isActive: true },
    select: {
      slug: true,
      name: true,
      kbli: true,
      summary: true,
      description: true,
      icon: true,
      packages: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        select: {
          slug: true,
          name: true,
          summary: true,
          priceFrom: true,
          estimatedDays: true,
          isFeatured: true,
        },
      },
    },
  });
}

export async function getPackage(categorySlug: string, packageSlug: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  return db.servicePackage.findFirst({
    where: {
      slug: packageSlug,
      isActive: true,
      category: { slug: categorySlug, isActive: true },
    },
    select: {
      slug: true,
      name: true,
      summary: true,
      description: true,
      priceFrom: true,
      priceNote: true,
      estimatedDays: true,
      category: { select: { slug: true, name: true } },
      requirements: {
        orderBy: { sortOrder: "asc" },
        select: { label: true, description: true, isRequired: true },
      },
    },
  });
}

export async function listFeaturedPackages() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  return db.servicePackage.findMany({
    where: { isActive: true, isFeatured: true, category: { isActive: true } },
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    select: {
      slug: true,
      name: true,
      summary: true,
      priceFrom: true,
      estimatedDays: true,
      category: { select: { slug: true, name: true } },
    },
  });
}
