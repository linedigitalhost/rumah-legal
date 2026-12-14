import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";

import { CategoryForm } from "@/components/admin/services/category-form";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/server/auth/session";
import { CATALOG_MANAGERS, getAdminCategory } from "@/server/services/catalog-admin.service";

export const metadata: Metadata = { title: "Ubah Kategori Layanan" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

type Props = PageProps<"/admin/layanan/kategori/[id]">;

export default function EditCategoryPage({ params }: Props) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/layanan"
        className="inline-flex items-center gap-2 text-sm text-navy-700 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke daftar layanan
      </Link>

      <Suspense fallback={<p className="text-sm text-slate">Memuat data kategori…</p>}>
        <EditCategoryContent params={params} />
      </Suspense>
    </div>
  );
}

async function EditCategoryContent({ params }: { params: Props["params"] }) {
  await requireRole(CATALOG_MANAGERS, "/admin/layanan");
  const { id } = await params;
  const category = await getAdminCategory(id);

  if (!category) {
    return (
      <div className="rounded-lg border border-line bg-white p-8">
        <h1 className="heading-section text-2xl text-navy-900">Kategori tidak ditemukan</h1>
        <p className="mt-2 text-sm text-slate">
          Kategori layanan yang Anda pilih tidak tersedia atau telah dihapus.
        </p>
        <Button asChild size="cta" className="mt-6">
          <Link href="/admin/layanan">Kembali ke Layanan</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="heading-section text-3xl text-navy-900">Ubah Kategori: {category.name}</h1>
          <p className="mt-1.5 text-sm text-slate tabular-nums">
            {category._count.packages} paket layanan · Diperbarui{" "}
            {dateFormat.format(category.updatedAt)} WITA
          </p>
        </div>
        {category.isActive && (
          <Button asChild size="sm" variant="outline-navy">
            <Link href={`/layanan/${category.slug}`} target="_blank">
              <ExternalLink aria-hidden className="size-3.5" />
              Lihat Halaman Publik
            </Link>
          </Button>
        )}
      </div>

      <CategoryForm category={category} />
    </>
  );
}
