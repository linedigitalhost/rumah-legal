import { z } from "@/lib/zod";

import {
  extractArticlePlainText,
  parseTiptapDoc,
  renderArticleHtml,
  type TiptapDoc,
} from "@/lib/article-content";
import { isValidRecordId } from "@/lib/validation/id";

export const ARTICLE_LIMITS = {
  titleMax: 180,
  slugMax: 120,
  excerptMax: 350,
  seoTitleMax: 70,
  seoDescriptionMax: 160,
  contentJsonMax: 300_000,
  categoryNameMax: 80,
} as const;

const slugField = z
  .string()
  .trim()
  .min(2, "Slug minimal 2 karakter.")
  .max(ARTICLE_LIMITS.slugMax, `Slug maksimal ${ARTICLE_LIMITS.slugMax} karakter.`)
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

export const articleCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama kategori minimal 2 karakter.")
    .max(
      ARTICLE_LIMITS.categoryNameMax,
      `Nama kategori maksimal ${ARTICLE_LIMITS.categoryNameMax} karakter.`,
    ),
  slug: slugField,
});

export const articleSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, "Judul artikel minimal 5 karakter.")
      .max(ARTICLE_LIMITS.titleMax, `Judul artikel maksimal ${ARTICLE_LIMITS.titleMax} karakter.`),
    slug: slugField,
    categoryId: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : v))
      .refine((v) => v === null || isValidRecordId(v), "Kategori tidak valid."),
    excerpt: z
      .string()
      .trim()
      .min(10, "Ringkasan artikel minimal 10 karakter.")
      .max(
        ARTICLE_LIMITS.excerptMax,
        `Ringkasan artikel maksimal ${ARTICLE_LIMITS.excerptMax} karakter.`,
      ),
    coverImageId: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : v))
      .refine((v) => v === null || isValidRecordId(v), "ID gambar sampul tidak valid."),
    contentJson: z
      .string()
      .min(2, "Isi artikel tidak boleh kosong.")
      .max(ARTICLE_LIMITS.contentJsonMax, "Isi artikel terlalu panjang."),
    seoTitle: optionalTrimmed(ARTICLE_LIMITS.seoTitleMax, "Judul SEO"),
    seoDescription: optionalTrimmed(ARTICLE_LIMITS.seoDescriptionMax, "Deskripsi SEO"),
  })
  .transform((data, ctx) => {
    let doc: TiptapDoc | null = null;
    try {
      doc = parseTiptapDoc(data.contentJson);
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        path: ["contentJson"],
        message: error instanceof Error ? error.message : "Format isi artikel tidak valid.",
      });
      return z.NEVER;
    }

    if (!doc) {
      ctx.addIssue({
        code: "custom",
        path: ["contentJson"],
        message: "Format isi artikel tidak valid.",
      });
      return z.NEVER;
    }

    const plainText = extractArticlePlainText(doc);
    if (plainText.length < 20) {
      ctx.addIssue({
        code: "custom",
        path: ["contentJson"],
        message: "Isi artikel minimal 20 karakter teks.",
      });
      return z.NEVER;
    }

    const contentHtml = renderArticleHtml(doc);
    return {
      title: data.title,
      slug: data.slug,
      categoryId: data.categoryId,
      excerpt: data.excerpt,
      coverImageId: data.coverImageId,
      contentJson: doc,
      contentHtml,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
    };
  });

export type ArticleInput = z.output<typeof articleSchema>;
export type ArticleCategoryInput = z.output<typeof articleCategorySchema>;
