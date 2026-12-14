import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";

import { PackageForm } from "@/components/admin/services/package-form";
import { PackageRequirementsSection } from "@/components/admin/services/package-requirements";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/server/auth/session";
import {
  CATALOG_MANAGERS,
  getAdminPackage,
  listCategoryOptions,
} from "@/server/services/catalog-admin.service";

export const metadata: Metadata = { title: "Ubah Paket Layanan" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

type Props = PageProps<"/admin/layanan/paket/[id]">;

export default function EditPackagePage({ params, searchParams }: Props) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/layanan"
        className="inline-flex items-center gap-2 text-sm text-navy-700 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke daftar layanan
      </Link>

      <Suspense fallback={<p className="text-sm text-slate">Memuat data paket…</p>}>
        <EditPackageContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EditPackageContent({
  params,
  searchParams,
}: {
  params: Props["params"];
  searchParams: Props["searchParams"];
}) {
  await requireRole(CATALOG_MANAGERS, "/admin/layanan");
  const [{ id }, query, categories] = await Promise.all([
    params,
    searchParams,
    listCategoryOptions(),
  ]);

  const pkg = await getAdminPackage(id);
  if (!pkg) {
    return (
      <div className="rounded-lg border border-line bg-white p-8">
        <h1 className="heading-section text-2xl text-navy-900">Paket layanan tidak ditemukan</h1>
        <p className="mt-2 text-sm text-slate">Paket layanan yang Anda pilih tidak tersedia.</p>
        <Button asChild size="cta" className="mt-6">
          <Link href="/admin/layanan">Kembali ke Layanan</Link>
        </Button>
      </div>
    );
  }

  const publicUrl = `/layanan/${pkg.category.slug}/${pkg.slug}`;
  const isVisibleOnPublic = pkg.isActive && pkg.category.isActive;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="heading-section text-3xl text-navy-900">Ubah Paket: {pkg.name}</h1>
          <p className="mt-1.5 text-sm text-slate tabular-nums">
            Kategori {pkg.category.name} · {pkg._count.orders} order terkait · Diperbarui{" "}
            {dateFormat.format(pkg.updatedAt)} WITA
          </p>
        </div>
        {isVisibleOnPublic && (
          <Button asChild size="sm" variant="outline-navy">
            <Link href={publicUrl} target="_blank">
              <ExternalLink aria-hidden className="size-3.5" />
              Lihat Halaman Publik
            </Link>
          </Button>
        )}
      </div>

      <PackageForm
        mode="edit"
        categories={categories}
        justCreated={query.dibuat === "1"}
        initial={{
          id: pkg.id,
          categoryId: pkg.categoryId,
          name: pkg.name,
          slug: pkg.slug,
          summary: pkg.summary,
          description: pkg.description,
          priceFrom: pkg.priceFrom,
          priceNote: pkg.priceNote,
          estimatedDays: pkg.estimatedDays,
          sortOrder: pkg.sortOrder,
          isFeatured: pkg.isFeatured,
          isActive: pkg.isActive,
          categorySlug: pkg.category.slug,
        }}
      />

      <PackageRequirementsSection
        packageId={pkg.id}
        requirements={pkg.requirements.map((req) => ({
          id: req.id,
          label: req.label,
          description: req.description,
          isRequired: req.isRequired,
          acceptedMime: req.acceptedMime,
          maxFiles: req.maxFiles,
          sortOrder: req.sortOrder,
          documentsCount: req._count.documents,
        }))}
      />
    </div>
  );
}
