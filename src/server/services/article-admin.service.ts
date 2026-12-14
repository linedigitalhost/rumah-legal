import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { extractArticlePlainText, hasUnverifiedMarker, type TiptapDoc } from "@/lib/article-nodes";
import { clampPage } from "@/lib/pagination";
import type { AppRole } from "@/lib/roles";
import type { ArticleCategoryInput, ArticleInput } from "@/lib/validation/article";
import { isValidRecordId } from "@/lib/validation/id";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import {
  deleteUnusedPublicImages,
  ensurePublicImageExists,
} from "@/server/services/public-file.service";

// Pengelolaan artikel & kategori artikel untuk admin (ADMIN & SUPER_ADMIN).
// Setiap fungsi memeriksa requireRole() sendiri di server dan mencatat ke ActivityLog.

export const ARTICLE_MANAGERS: readonly AppRole[] = ["ADMIN", "SUPER_ADMIN"];

export type ArticleErrorCode = "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "INVALID_INPUT";

export class ArticleServiceError extends Error {
  readonly code: ArticleErrorCode;
  readonly field?: string;

  constructor(code: ArticleErrorCode, message: string, field?: string) {
    super(message);
    this.code = code;
    this.field = field;
  }
}

async function requireArticleManager() {
  const actor = await requireRole(ARTICLE_MANAGERS, "/admin/konten");
  if (!ARTICLE_MANAGERS.includes(actor.role)) {
    throw new ArticleServiceError("FORBIDDEN", "Anda tidak berhak mengelola konten artikel.");
  }
  return actor;
}

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function assertValidIdOrThrow(value: unknown) {
  if (!isValidRecordId(value)) {
    throw new ArticleServiceError("NOT_FOUND", "Data tidak ditemukan.");
  }
}

export async function listAdminArticleCategories() {
  await requireArticleManager();

  return db.articleCategory.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { articles: true } },
    },
  });
}

export async function createArticleCategory(
  data: ArticleCategoryInput,
  ipAddress: string | null = null,
) {
  const actor = await requireArticleManager();

  try {
    return await db.$transaction(async (tx) => {
      const created = await tx.articleCategory.create({
        data: { name: data.name, slug: data.slug },
        select: { id: true, name: true, slug: true },
      });

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "article_category.create",
          entityType: "ArticleCategory",
          entityId: created.id,
          ipAddress,
          metadata: { name: created.name, slug: created.slug },
        },
      });

      return created;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ArticleServiceError("CONFLICT", "Slug kategori artikel sudah digunakan.", "slug");
    }
    throw error;
  }
}

export async function updateArticleCategory(
  categoryId: string,
  data: ArticleCategoryInput,
  ipAddress: string | null = null,
) {
  const actor = await requireArticleManager();
  assertValidIdOrThrow(categoryId);

  const existing = await db.articleCategory.findUnique({
    where: { id: categoryId },
    select: { id: true, slug: true },
  });
  if (!existing) {
    throw new ArticleServiceError("NOT_FOUND", "Kategori artikel tidak ditemukan.");
  }

  try {
    return await db.$transaction(async (tx) => {
      const updated = await tx.articleCategory.update({
        where: { id: categoryId },
        data: { name: data.name, slug: data.slug },
        select: { id: true, name: true, slug: true },
      });

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "article_category.update",
          entityType: "ArticleCategory",
          entityId: updated.id,
          ipAddress,
          metadata: { name: updated.name, slug: updated.slug },
        },
      });

      return updated;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ArticleServiceError("CONFLICT", "Slug kategori artikel sudah digunakan.", "slug");
    }
    throw error;
  }
}

export type AdminArticleListFilter = {
  q?: string;
  status?: "all" | "published" | "draft";
  categoryId?: string;
  page?: number;
  pageSize?: number;
};

export async function listAdminArticles(filter: AdminArticleListFilter = {}) {
  await requireArticleManager();

  const q = filter.q?.trim() ?? "";
  const status = filter.status ?? "all";
  const categoryId =
    filter.categoryId && isValidRecordId(filter.categoryId) ? filter.categoryId : "";
  const pageSize = Math.min(Math.max(filter.pageSize ?? 12, 1), 50);

  const where: Prisma.ArticleWhereInput = {
    ...(status === "published" ? { isPublished: true } : {}),
    ...(status === "draft" ? { isPublished: false } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { excerpt: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [filteredTotal, totalAll, publishedAll, draftAll, categories] = await Promise.all([
    db.article.count({ where }),
    db.article.count(),
    db.article.count({ where: { isPublished: true } }),
    db.article.count({ where: { isPublished: false } }),
    db.articleCategory.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  const requestedPage = clampPage(filter.page);
  const totalPages = Math.max(1, Math.ceil(filteredTotal / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const skip = (page - 1) * pageSize;

  const items = await db.article.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }],
    skip,
    take: pageSize,
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      isPublished: true,
      publishedAt: true,
      updatedAt: true,
      coverImageId: true,
      category: { select: { id: true, name: true, slug: true } },
      author: { select: { name: true } },
    },
  });

  return {
    items,
    categories,
    total: filteredTotal,
    page,
    totalPages,
    counts: { all: totalAll, published: publishedAll, draft: draftAll },
  };
}

export async function getAdminArticle(articleId: string) {
  await requireArticleManager();
  if (!isValidRecordId(articleId)) return null;

  return db.article.findUnique({
    where: { id: articleId },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      contentJson: true,
      contentHtml: true,
      coverImageId: true,
      categoryId: true,
      seoTitle: true,
      seoDescription: true,
      isPublished: true,
      publishedAt: true,
      createdAt: true,
      updatedAt: true,
      category: { select: { id: true, name: true, slug: true } },
      author: { select: { name: true } },
    },
  });
}

function assertPublishable(text: { title: string; excerpt: string; contentJson: unknown }) {
  const body = extractArticlePlainText(text.contentJson as TiptapDoc);
  if (hasUnverifiedMarker(`${text.title} ${text.excerpt} ${body}`)) {
    throw new ArticleServiceError(
      "INVALID_INPUT",
      "Masih ada catatan [Perlu verifikasi ...] di artikel. Periksa lalu hapus sebelum menerbitkan.",
      "contentJson",
    );
  }
}

/** ID gambar publik yang dipakai artikel: sampul dan gambar di dalam isi. */
function articleImageIds(coverImageId: string | null, contentHtml: string) {
  const inline = [...contentHtml.matchAll(/\/api\/files\/([a-zA-Z0-9_-]{4,64})/g)].map(
    (m) => m[1]!,
  );
  return [...(coverImageId ? [coverImageId] : []), ...inline];
}

async function assertReferencesValid(categoryId: string | null, coverImageId: string | null) {
  if (categoryId) {
    const cat = await db.articleCategory.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!cat) {
      throw new ArticleServiceError(
        "INVALID_INPUT",
        "Kategori artikel tidak ditemukan.",
        "categoryId",
      );
    }
  }
  if (coverImageId) {
    const exists = await ensurePublicImageExists(coverImageId);
    if (!exists) {
      throw new ArticleServiceError(
        "INVALID_INPUT",
        "Gambar sampul tidak ditemukan atau belum diunggah.",
        "coverImageId",
      );
    }
  }
}

export async function createArticle(
  data: ArticleInput,
  publishNow: boolean,
  ipAddress: string | null = null,
) {
  const actor = await requireArticleManager();
  await assertReferencesValid(data.categoryId, data.coverImageId);
  if (publishNow) assertPublishable(data);

  try {
    return await db.$transaction(async (tx) => {
      const created = await tx.article.create({
        data: {
          title: data.title,
          slug: data.slug,
          excerpt: data.excerpt,
          contentJson: data.contentJson as Prisma.InputJsonValue,
          contentHtml: data.contentHtml,
          coverImageId: data.coverImageId,
          categoryId: data.categoryId,
          authorId: actor.id,
          seoTitle: data.seoTitle,
          seoDescription: data.seoDescription,
          isPublished: publishNow,
          publishedAt: publishNow ? new Date() : null,
        },
        select: { id: true, slug: true, isPublished: true },
      });

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: publishNow ? "article.publish" : "article.create",
          entityType: "Article",
          entityId: created.id,
          ipAddress,
          metadata: { slug: created.slug, isPublished: created.isPublished },
        },
      });

      return created;
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ArticleServiceError("CONFLICT", "Slug artikel sudah digunakan.", "slug");
    }
    throw error;
  }
}

export async function updateArticle(
  articleId: string,
  data: ArticleInput,
  publishIntent: "keep" | "publish" | "draft",
  ipAddress: string | null = null,
) {
  const actor = await requireArticleManager();
  assertValidIdOrThrow(articleId);

  const existing = await db.article.findUnique({
    where: { id: articleId },
    select: {
      id: true,
      isPublished: true,
      publishedAt: true,
      coverImageId: true,
      contentHtml: true,
    },
  });
  if (!existing) {
    throw new ArticleServiceError("NOT_FOUND", "Artikel tidak ditemukan.");
  }

  await assertReferencesValid(data.categoryId, data.coverImageId);

  const nextPublished =
    publishIntent === "keep" ? existing.isPublished : publishIntent === "publish";
  const nextPublishedAt = nextPublished ? (existing.publishedAt ?? new Date()) : null;
  if (nextPublished) assertPublishable(data);

  try {
    const saved = await db.$transaction(async (tx) => {
      const updated = await tx.article.update({
        where: { id: articleId },
        data: {
          title: data.title,
          slug: data.slug,
          excerpt: data.excerpt,
          contentJson: data.contentJson as Prisma.InputJsonValue,
          contentHtml: data.contentHtml,
          coverImageId: data.coverImageId,
          categoryId: data.categoryId,
          seoTitle: data.seoTitle,
          seoDescription: data.seoDescription,
          isPublished: nextPublished,
          publishedAt: nextPublishedAt,
        },
        select: { id: true, slug: true, isPublished: true },
      });

      const action =
        existing.isPublished !== nextPublished
          ? nextPublished
            ? "article.publish"
            : "article.unpublish"
          : "article.update";

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action,
          entityType: "Article",
          entityId: updated.id,
          ipAddress,
          metadata: { slug: updated.slug, isPublished: updated.isPublished },
        },
      });

      return updated;
    });
    await deleteUnusedPublicImages(articleImageIds(existing.coverImageId, existing.contentHtml));
    return saved;
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ArticleServiceError("CONFLICT", "Slug artikel sudah digunakan.", "slug");
    }
    throw error;
  }
}

export async function setArticlePublished(
  articleId: string,
  publish: boolean,
  ipAddress: string | null = null,
) {
  const actor = await requireArticleManager();
  assertValidIdOrThrow(articleId);

  const existing = await db.article.findUnique({
    where: { id: articleId },
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      contentJson: true,
      isPublished: true,
      publishedAt: true,
    },
  });
  if (!existing) {
    throw new ArticleServiceError("NOT_FOUND", "Artikel tidak ditemukan.");
  }
  if (publish) assertPublishable(existing);

  return db.$transaction(async (tx) => {
    const updated = await tx.article.update({
      where: { id: articleId },
      data: {
        isPublished: publish,
        publishedAt: publish ? (existing.publishedAt ?? new Date()) : null,
      },
      select: { id: true, slug: true, isPublished: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: publish ? "article.publish" : "article.unpublish",
        entityType: "Article",
        entityId: updated.id,
        ipAddress,
        metadata: { slug: updated.slug, from: String(existing.isPublished), to: String(publish) },
      },
    });

    return updated;
  });
}
