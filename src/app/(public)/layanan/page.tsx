import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { ConsultCta } from "@/components/public/consult-cta";
import { PageHero } from "@/components/public/page-hero";
import { CardGridSkeleton, CategoryCard } from "@/components/public/service-cards";
import { listCategories } from "@/server/services/catalog";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Layanan",
  description:
    "Layanan legal & perizinan, konsultasi pajak, konsultasi bisnis, serta properti dari PT Rumah Legal Indonesia di Banjarmasin.",
  path: "/layanan",
});

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Layanan Kami"
        title="Satu pintu untuk urusan legal, pajak, bisnis, dan properti"
        description="Pilih bidang layanan untuk melihat paket, perkiraan waktu, dan dokumen yang perlu disiapkan."
        breadcrumbs={[{ label: "Layanan" }]}
      />
      <section className="section">
        <div className="container-page">
          <Suspense fallback={<CardGridSkeleton />}>
            <CategoryGrid />
          </Suspense>
        </div>
      </section>
      <ConsultCta />
    </>
  );
}

async function CategoryGrid() {
  await connection(); // data dibaca saat request, bukan saat build
  const categories = await listCategories();

  if (categories.length === 0) {
    return (
      <p className="text-slate">
        Daftar layanan sedang diperbarui. Silakan hubungi kami untuk informasi layanan.
      </p>
    );
  }
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {categories.map((c) => (
        <CategoryCard key={c.slug} {...c} headingAs="h2" />
      ))}
    </div>
  );
}
