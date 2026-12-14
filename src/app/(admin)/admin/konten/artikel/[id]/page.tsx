import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { ArticleForm } from "@/components/admin/content/article-form";
import { EMPTY_TIPTAP_DOC, parseTiptapDoc } from "@/lib/article-content";
import { requireRole } from "@/server/auth/session";
import {
  ARTICLE_MANAGERS,
  getAdminArticle,
  listAdminArticleCategories,
} from "@/server/services/article-admin.service";

export const metadata: Metadata = { title: "Sunting Artikel" };

type Props = PageProps<"/admin/konten/artikel/[id]">;

export default function EditArticlePage({ params, searchParams }: Props) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/konten"
        className="inline-flex items-center gap-2 text-sm text-navy-700 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke daftar artikel
      </Link>

      <Suspense fallback={<p className="text-sm text-slate">Memuat artikel…</p>}>
        <EditArticleContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EditArticleContent({ params, searchParams }: Props) {
  await requireRole(ARTICLE_MANAGERS, "/admin/konten");
  const [{ id }, query, categories] = await Promise.all([
    params,
    searchParams,
    listAdminArticleCategories(),
  ]);
  const article = await getAdminArticle(id);
  if (!article) notFound();

  const parsedDoc = parseTiptapDoc(article.contentJson) ?? EMPTY_TIPTAP_DOC;

  return (
    <>
      <div>
        <h1 className="heading-section text-3xl text-navy-900">Sunting Artikel</h1>
        <p className="mt-1.5 text-sm text-slate">
          Perbarui isi, kategori, sampul, atau status publikasi artikel.
        </p>
      </div>

      <ArticleForm
        mode="edit"
        categories={categories}
        justCreated={query.dibuat === "1"}
        initial={{
          id: article.id,
          title: article.title,
          slug: article.slug,
          categoryId: article.categoryId,
          excerpt: article.excerpt,
          coverImageId: article.coverImageId,
          contentJson: parsedDoc,
          contentHtml: article.contentHtml,
          seoTitle: article.seoTitle,
          seoDescription: article.seoDescription,
          isPublished: article.isPublished,
        }}
      />
    </>
  );
}
