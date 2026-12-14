import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { PropertyForm } from "@/components/admin/properties/property-form";
import { requireRole } from "@/server/auth/session";
import { PROPERTY_MANAGERS } from "@/server/services/property-admin.service";

export const metadata: Metadata = { title: "Tambah Listing Properti" };

export default function NewPropertyPage() {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/properti"
        className="inline-flex items-center gap-2 text-sm text-navy-700 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke daftar properti
      </Link>

      <div>
        <h1 className="heading-section text-3xl text-navy-900">Tambah Listing Properti</h1>
        <p className="mt-1.5 text-sm text-slate">
          Isi data utama properti terlebih dahulu. Setelah tersimpan, Anda dapat mengunggah galeri
          foto.
        </p>
      </div>

      <Suspense fallback={<p className="text-sm text-slate">Memuat formulir properti…</p>}>
        <NewPropertyContent />
      </Suspense>
    </div>
  );
}

async function NewPropertyContent() {
  await requireRole(PROPERTY_MANAGERS, "/admin/properti/baru");

  return (
    <PropertyForm
      mode="create"
      initial={{
        title: "",
        slug: "",
        description: "",
        listingType: "SALE",
        propertyType: "HOUSE",
        status: "AVAILABLE",
        price: "",
        pricePeriod: "tahun",
        city: "Banjarmasin",
        district: "",
        address: "",
        landAreaM2: null,
        buildingAreaM2: null,
        bedrooms: null,
        bathrooms: null,
        certificate: "SHM",
        latitude: null,
        longitude: null,
        isFeatured: false,
        isPublished: false,
      }}
    />
  );
}
