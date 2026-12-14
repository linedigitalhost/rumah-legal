import type { Metadata } from "next";
import { Suspense } from "react";

import {
  CreateArticleCategoryForm,
  EditArticleCategoryRow,
} from "@/components/admin/content/category-manager";
import { ContentNav } from "@/components/admin/content/content-nav";
import { requireRole } from "@/server/auth/session";
import {
  ARTICLE_MANAGERS,
  listAdminArticleCategories,
} from "@/server/services/article-admin.service";

export const metadata: Metadata = { title: "Kategori Artikel" };

export default function AdminArticleCategoriesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-section text-3xl text-navy-900">Kategori Artikel</h1>
        <p className="mt-1.5 text-sm text-slate">
          Kelompokkan artikel berdasarkan topik hukum, pajak, bisnis, atau properti.
        </p>
      </div>

      <ContentNav active="kategori" />

      <Suspense fallback={<p className="text-sm text-slate">Memuat kategori artikel…</p>}>
        <CategoriesContent />
      </Suspense>
    </div>
  );
}

async function CategoriesContent() {
  await requireRole(ARTICLE_MANAGERS, "/admin/konten/kategori");
  const categories = await listAdminArticleCategories();

  return (
    <div className="space-y-6">
      <CreateArticleCategoryForm />

      {categories.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-8 text-center text-sm text-slate">
          Belum ada kategori artikel. Tambahkan kategori pertama di atas.
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((category) => (
            <EditArticleCategoryRow key={category.id} category={category} />
          ))}
        </div>
      )}
    </div>
  );
}
