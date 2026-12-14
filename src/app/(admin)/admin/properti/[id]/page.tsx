import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { PropertyForm } from "@/components/admin/properties/property-form";
import { PropertyGalleryManager } from "@/components/admin/properties/property-gallery";
import { requireRole } from "@/server/auth/session";
import { getAdminProperty, PROPERTY_MANAGERS } from "@/server/services/property-admin.service";

export const metadata: Metadata = { title: "Kelola Listing Properti" };

type Props = PageProps<"/admin/properti/[id]">;

export default function EditPropertyPage({ params, searchParams }: Props) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/properti"
        className="inline-flex items-center gap-2 text-sm text-navy-700 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke daftar properti
      </Link>

      <Suspense fallback={<p className="text-sm text-slate">Memuat detail properti…</p>}>
        <EditPropertyContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EditPropertyContent({ params, searchParams }: Props) {
  await requireRole(PROPERTY_MANAGERS, "/admin/properti");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const property = await getAdminProperty(id);
  if (!property) notFound();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="heading-section text-3xl text-navy-900">Kelola Listing Properti</h1>
        <p className="mt-1.5 text-sm text-slate">
          Perbarui detail properti, status ketersediaan, serta urutan foto galeri.
        </p>
      </div>

      <PropertyForm mode="edit" initial={property} justCreated={query.dibuat === "1"} />

      <PropertyGalleryManager propertyId={property.id} images={property.images} />
    </div>
  );
}
