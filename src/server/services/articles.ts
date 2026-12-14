import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { ARTICLES_TAG } from "@/lib/cache-tags";
import { clampPage } from "@/lib/pagination";
import { db } from "@/server/db";

// Artikel publik & kategorinya (P-06). Hanya membaca data berstatus isPublished: true.
// Pemanggil wajib memanggil `await connection()` di dalam <Suspense> sebelum fungsi ini.

const PAGE_SIZE = 9;

export async function listPublicArticleCategories() {
  "use cache";
  cacheTag(ARTICLES_TAG);
  cacheLife("hours");

  return db.articleCategory.findMany({
    where: { articles: { some: { isPublished: true } } },
    orderBy: { name: "asc" },
    select: {
      slug: true,
      name: true,
      _count: {
        select: {
          articles: { where: { isPublished: true } },
        },
      },
    },
  });
}

export async function listPublishedArticles({
  categorySlug = "",
  page: rawPage = 1,
  pageSize = PAGE_SIZE,
}: {
  categorySlug?: string;
  page?: number;
  pageSize?: number;
} = {}) {
  "use cache";
  cacheTag(ARTICLES_TAG);
  cacheLife("hours");

  const cleanCategory = categorySlug.trim().toLowerCase();
  const safeSize = Math.min(Math.max(pageSize, 1), 24);
  const where = {
    isPublished: true,
    ...(cleanCategory ? { category: { slug: cleanCategory } } : {}),
  };

  const total = await db.article.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / safeSize));
  const page = Math.min(clampPage(rawPage), totalPages);
  const skip = (page - 1) * safeSize;

  const items = await db.article.findMany({
    where,
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    skip,
    take: safeSize,
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      coverImageId: true,
      publishedAt: true,
      updatedAt: true,
      category: { select: { slug: true, name: true } },
      author: { select: { name: true } },
    },
  });

  return { items, total, page, totalPages };
}

export async function getPublishedArticleBySlug(slug: string) {
  "use cache";
  cacheTag(ARTICLES_TAG);
  cacheLife("hours");

  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug || cleanSlug.length > 160) return null;

  return db.article.findFirst({
    where: {
      slug: cleanSlug,
      isPublished: true,
    },
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      contentHtml: true,
      coverImageId: true,
      seoTitle: true,
      seoDescription: true,
      publishedAt: true,
      updatedAt: true,
      category: { select: { id: true, slug: true, name: true } },
      author: { select: { name: true } },
    },
  });
}

export async function listRelatedPublishedArticles({
  excludeId,
  categoryId,
}: {
  excludeId: string;
  categoryId: string | null;
}) {
  "use cache";
  cacheTag(ARTICLES_TAG);
  cacheLife("hours");

  return db.article.findMany({
    where: {
      isPublished: true,
      id: { not: excludeId },
      ...(categoryId ? { categoryId } : {}),
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: 3,
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      coverImageId: true,
      publishedAt: true,
      category: { select: { slug: true, name: true } },
    },
  });
}

export async function listPublishedArticleSlugsForSitemap() {
  "use cache";
  cacheTag(ARTICLES_TAG);
  cacheLife("hours");

  return db.article.findMany({
    where: { isPublished: true },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    select: {
      slug: true,
      updatedAt: true,
    },
  });
}
