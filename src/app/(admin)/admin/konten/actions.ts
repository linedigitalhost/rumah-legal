"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { ARTICLES_TAG } from "@/lib/cache-tags";
import { articleCategorySchema, articleSchema } from "@/lib/validation/article";
import { serviceFieldErrors, type ServiceFormState } from "@/lib/validation/service";
import { requireRole } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import {
  ARTICLE_MANAGERS,
  ArticleServiceError,
  createArticle,
  createArticleCategory,
  setArticlePublished,
  updateArticle,
  updateArticleCategory,
} from "@/server/services/article-admin.service";
import {
  PUBLIC_IMAGE_MANAGERS,
  PublicFileError,
  uploadPublicImage,
} from "@/server/services/public-file.service";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "");
}

function invalid(
  errors: Record<string, string>,
  values?: Record<string, string>,
): ServiceFormState {
  return {
    status: "error",
    message: "Periksa kembali isian yang ditandai.",
    errors,
    values,
  };
}

function handleArticleError(error: unknown, values?: Record<string, string>): ServiceFormState {
  if (error instanceof ArticleServiceError) {
    return {
      status: "error",
      message: error.message,
      errors: error.field ? { [error.field]: error.message } : undefined,
      values,
    };
  }
  console.error("[admin/konten] operasi gagal:", error);
  return {
    status: "error",
    message: "Terjadi gangguan di sisi kami. Perubahan belum disimpan, silakan coba lagi.",
    values,
  };
}

export type ImageUploadResult =
  { ok: true; id: string; url: string; originalName: string } | { ok: false; error: string };

export async function uploadPublicImageAction(formData: FormData): Promise<ImageUploadResult> {
  await requireRole(PUBLIC_IMAGE_MANAGERS, "/admin/konten");
  const entry = formData.get("file");
  if (!(entry instanceof File)) {
    return { ok: false, error: "Pilih file gambar JPG atau PNG terlebih dahulu." };
  }

  try {
    const buffer = new Uint8Array(await entry.arrayBuffer());
    const ip = clientIp(await headers());
    const uploaded = await uploadPublicImage({
      fileName: entry.name,
      data: buffer,
      ipAddress: ip,
    });
    return {
      ok: true,
      id: uploaded.id,
      url: uploaded.url,
      originalName: uploaded.originalName,
    };
  } catch (error) {
    if (error instanceof PublicFileError) {
      return { ok: false, error: error.message };
    }
    console.error("[admin/konten] unggah gambar gagal:", error);
    return { ok: false, error: "Gambar gagal diproses. Silakan coba lagi." };
  }
}

export async function createArticleAction(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(ARTICLE_MANAGERS, "/admin/konten/artikel/baru");

  const values = {
    title: str(formData, "title"),
    slug: str(formData, "slug"),
    categoryId: str(formData, "categoryId"),
    excerpt: str(formData, "excerpt"),
    coverImageId: str(formData, "coverImageId"),
    contentJson: str(formData, "contentJson"),
    seoTitle: str(formData, "seoTitle"),
    seoDescription: str(formData, "seoDescription"),
  };
  const publishNow = str(formData, "intent") === "publish";

  const parsed = articleSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  let createdId: string;
  try {
    const ip = clientIp(await headers());
    const created = await createArticle(parsed.data, publishNow, ip);
    createdId = created.id;
  } catch (error) {
    return handleArticleError(error, values);
  }

  updateTag(ARTICLES_TAG);
  revalidatePath("/admin/konten");
  revalidatePath("/artikel");
  revalidatePath("/sitemap.xml");
  redirect(`/admin/konten/artikel/${createdId}?dibuat=1`);
}

export async function updateArticleAction(
  articleId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(ARTICLE_MANAGERS, "/admin/konten");

  const values = {
    title: str(formData, "title"),
    slug: str(formData, "slug"),
    categoryId: str(formData, "categoryId"),
    excerpt: str(formData, "excerpt"),
    coverImageId: str(formData, "coverImageId"),
    contentJson: str(formData, "contentJson"),
    seoTitle: str(formData, "seoTitle"),
    seoDescription: str(formData, "seoDescription"),
  };

  const intentRaw = str(formData, "intent");
  const publishIntent =
    intentRaw === "publish" ? "publish" : intentRaw === "draft" ? "draft" : "keep";

  const parsed = articleSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  let updatedStatus = false;
  try {
    const ip = clientIp(await headers());
    const updated = await updateArticle(articleId, parsed.data, publishIntent, ip);
    updatedStatus = updated.isPublished;
  } catch (error) {
    return handleArticleError(error, values);
  }

  updateTag(ARTICLES_TAG);
  revalidatePath("/admin/konten");
  revalidatePath(`/admin/konten/artikel/${articleId}`);
  revalidatePath("/artikel");
  revalidatePath("/sitemap.xml");
  return {
    status: "success",
    message:
      publishIntent === "publish"
        ? "Artikel disimpan dan diterbitkan."
        : publishIntent === "draft"
          ? "Artikel disimpan dan dikembalikan ke draf."
          : updatedStatus
            ? "Perubahan artikel terbit telah disimpan."
            : "Draf artikel telah disimpan.",
    savedAt: Date.now(),
  };
}

export async function toggleArticlePublishAction(
  articleId: string,
  nextPublished: boolean,
): Promise<{ ok: boolean; message?: string }> {
  await requireRole(ARTICLE_MANAGERS, "/admin/konten");

  try {
    const ip = clientIp(await headers());
    await setArticlePublished(articleId, nextPublished, ip);
  } catch (error) {
    if (error instanceof ArticleServiceError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: "Status publikasi artikel gagal diperbarui." };
  }

  updateTag(ARTICLES_TAG);
  revalidatePath("/admin/konten");
  revalidatePath(`/admin/konten/artikel/${articleId}`);
  revalidatePath("/artikel");
  revalidatePath("/sitemap.xml");
  return { ok: true };
}

export async function createArticleCategoryAction(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(ARTICLE_MANAGERS, "/admin/konten/kategori");

  const values = {
    name: str(formData, "name"),
    slug: str(formData, "slug"),
  };

  const parsed = articleCategorySchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    const ip = clientIp(await headers());
    await createArticleCategory(parsed.data, ip);
  } catch (error) {
    return handleArticleError(error, values);
  }

  updateTag(ARTICLES_TAG);
  revalidatePath("/admin/konten");
  revalidatePath("/admin/konten/kategori");
  revalidatePath("/artikel");
  return {
    status: "success",
    message: "Kategori artikel baru berhasil ditambahkan.",
    savedAt: Date.now(),
  };
}

export async function updateArticleCategoryAction(
  categoryId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(ARTICLE_MANAGERS, "/admin/konten/kategori");

  const values = {
    name: str(formData, "name"),
    slug: str(formData, "slug"),
  };

  const parsed = articleCategorySchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    const ip = clientIp(await headers());
    await updateArticleCategory(categoryId, parsed.data, ip);
  } catch (error) {
    return handleArticleError(error, values);
  }

  updateTag(ARTICLES_TAG);
  revalidatePath("/admin/konten");
  revalidatePath("/admin/konten/kategori");
  revalidatePath("/artikel");
  return {
    status: "success",
    message: "Kategori artikel telah diperbarui.",
    savedAt: Date.now(),
  };
}
