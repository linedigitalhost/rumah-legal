import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { ArticleForm } from "@/components/admin/content/article-form";
import { EMPTY_TIPTAP_DOC } from "@/lib/article-content";
import { requireRole } from "@/server/auth/session";
import {
  ARTICLE_MANAGERS,
  listAdminArticleCategories,
} from "@/server/services/article-admin.service";

export const metadata: Metadata = { title: "Tulis Artikel Baru" };

export default function NewArticlePage() {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/konten"
        className="inline-flex items-center gap-2 text-sm text-navy-700 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke daftar artikel
      </Link>

      <div>
        <h1 className="heading-section text-3xl text-navy-900">Tulis Artikel Baru</h1>
        <p className="mt-1.5 text-sm text-slate">
          Simpan sebagai draf untuk ditinjau terlebih dahulu, atau terbitkan langsung ke halaman
          publik.
        </p>
      </div>

      <Suspense fallback={<p className="text-sm text-slate">Memuat editor artikel…</p>}>
        <NewArticleContent />
      </Suspense>
    </div>
  );
}

async function NewArticleContent() {
  await requireRole(ARTICLE_MANAGERS, "/admin/konten/artikel/baru");
  const categories = await listAdminArticleCategories();

  return (
    <ArticleForm
      mode="create"
      categories={categories}
      initial={{
        title: "",
        slug: "",
        categoryId: categories[0]?.id ?? null,
        excerpt: "",
        coverImageId: null,
        contentJson: EMPTY_TIPTAP_DOC,
        seoTitle: null,
        seoDescription: null,
        isPublished: false,
      }}
    />
  );
}
