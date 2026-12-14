import type { Metadata } from "next";
import { Suspense } from "react";

import { ContentNav } from "@/components/admin/content/content-nav";
import { CreateFaqForm, EditFaqCard } from "@/components/admin/content/faq-manager";
import { requireRole } from "@/server/auth/session";
import { CONTENT_MANAGERS, listAdminFaqs } from "@/server/services/content-admin.service";

export const metadata: Metadata = { title: "Kelola FAQ" };

export default function AdminFaqPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-section text-3xl text-navy-900">Kelola FAQ</h1>
        <p className="mt-1.5 text-sm text-slate">
          Perbarui pertanyaan dan jawaban yang tampil pada halaman publik FAQ.
        </p>
      </div>

      <ContentNav active="faq" />

      <Suspense fallback={<p className="text-sm text-slate">Memuat daftar FAQ…</p>}>
        <FaqContent />
      </Suspense>
    </div>
  );
}

async function FaqContent() {
  await requireRole(CONTENT_MANAGERS, "/admin/konten/faq");
  const { faqs, categories } = await listAdminFaqs();

  return (
    <div className="space-y-6">
      <CreateFaqForm categories={categories} />

      {faqs.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-8 text-center text-sm text-slate">
          Belum ada pertanyaan FAQ tersimpan.
        </div>
      ) : (
        <div className="space-y-4">
          {faqs.map((faq) => (
            <EditFaqCard key={faq.id} faq={faq} categories={categories} />
          ))}
        </div>
      )}
    </div>
  );
}
