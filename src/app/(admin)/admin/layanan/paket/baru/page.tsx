import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { PackageForm } from "@/components/admin/services/package-form";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/server/auth/session";
import { CATALOG_MANAGERS, listCategoryOptions } from "@/server/services/catalog-admin.service";

export const metadata: Metadata = { title: "Tambah Paket Layanan" };

type Props = PageProps<"/admin/layanan/paket/baru">;

export default function NewPackagePage({ searchParams }: Props) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/layanan"
        className="inline-flex items-center gap-2 text-sm text-navy-700 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke daftar layanan
      </Link>

      <div>
        <h1 className="heading-section text-3xl text-navy-900">Tambah Paket Layanan</h1>
        <p className="mt-1.5 text-sm text-slate">
          Buat paket baru lalu tambahkan syarat dokumen yang perlu disiapkan klien.
        </p>
      </div>

      <Suspense fallback={<p className="text-sm text-slate">Memuat formulir paket…</p>}>
        <NewPackageContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewPackageContent({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requireRole(CATALOG_MANAGERS, "/admin/layanan/paket/baru");
  const [categories, query] = await Promise.all([listCategoryOptions(), searchParams]);

  if (categories.length === 0) {
    return (
      <div className="rounded-lg border border-line bg-white p-8">
        <p className="text-sm text-slate">
          Belum ada kategori layanan. Pastikan data kategori sudah tersedia sebelum menambah paket.
        </p>
        <Button asChild size="cta" className="mt-6">
          <Link href="/admin/layanan">Kembali ke Layanan</Link>
        </Button>
      </div>
    );
  }

  const requestedCategory = typeof query.kategori === "string" ? query.kategori : "";
  const defaultCategoryId =
    categories.find((c) => c.id === requestedCategory)?.id ?? categories[0]!.id;

  return (
    <PackageForm
      mode="create"
      categories={categories}
      initial={{
        categoryId: defaultCategoryId,
        name: "",
        slug: "",
        summary: "",
        description: null,
        priceFrom: 0,
        priceNote: null,
        estimatedDays: null,
        sortOrder: 0,
        isFeatured: false,
        isActive: true,
      }}
    />
  );
}
