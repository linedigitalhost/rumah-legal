import type { Metadata } from "next";
import { Suspense } from "react";

import { ContentNav } from "@/components/admin/content/content-nav";
import {
  CreateTestimonialForm,
  EditTestimonialCard,
} from "@/components/admin/content/testimonial-manager";
import { requireRole } from "@/server/auth/session";
import { CONTENT_MANAGERS, listAdminTestimonials } from "@/server/services/content-admin.service";

export const metadata: Metadata = { title: "Kelola Testimoni" };

export default function AdminTestimonialsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-section text-3xl text-navy-900">Kelola Testimoni</h1>
        <p className="mt-1.5 text-sm text-slate">
          Kelola ulasan klien asli yang ditampilkan pada halaman beranda.
        </p>
      </div>

      <ContentNav active="testimoni" />

      <Suspense fallback={<p className="text-sm text-slate">Memuat daftar testimoni…</p>}>
        <TestimonialsContent />
      </Suspense>
    </div>
  );
}

async function TestimonialsContent() {
  await requireRole(CONTENT_MANAGERS, "/admin/konten/testimoni");
  const items = await listAdminTestimonials();

  return (
    <div className="space-y-6">
      <CreateTestimonialForm />

      {items.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-8 text-center text-sm text-slate">
          Belum ada testimoni klien tersimpan.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <EditTestimonialCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
