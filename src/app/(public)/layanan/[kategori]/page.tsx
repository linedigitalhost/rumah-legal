import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { ConsultCta } from "@/components/public/consult-cta";
import { PageHero } from "@/components/public/page-hero";
import { CardGridSkeleton, PackageCard, ServiceIcon } from "@/components/public/service-cards";
import { Paragraphs } from "@/components/shared/paragraphs";
import { pageMetadata } from "@/lib/seo";
import { getCategory } from "@/server/services/catalog";

type Props = PageProps<"/layanan/[kategori]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { kategori } = await params;
  const category = await getCategory(kategori);
  if (!category) notFound();
  return pageMetadata({
    title: category.name,
    description: category.summary,
    path: `/layanan/${category.slug}`,
  });
}

export default function CategoryPage({ params }: Props) {
  return (
    <>
      <Suspense fallback={<CategorySkeleton />}>
        <CategoryContent params={params} />
      </Suspense>
      <ConsultCta />
    </>
  );
}

async function CategoryContent({ params }: { params: Props["params"] }) {
  await connection();
  const { kategori } = await params;
  const category = await getCategory(kategori);
  if (!category) notFound();

  return (
    <>
      <PageHero
        eyebrow={category.kbli ? `Layanan · KBLI ${category.kbli}` : "Layanan"}
        title={category.name}
        description={category.summary}
        breadcrumbs={[{ href: "/layanan", label: "Layanan" }, { label: category.name }]}
      />
      <section className="section">
        <div className="container-page grid gap-14 lg:grid-cols-[1fr_2fr]">
          <div>
            <span className="flex size-14 items-center justify-center rounded-full border border-gold-300 text-gold-700">
              <ServiceIcon name={category.icon} className="size-7" />
            </span>
            {category.description && (
              <Paragraphs
                text={category.description}
                className="mt-6 space-y-4 leading-relaxed text-charcoal"
              />
            )}
          </div>
          <div>
            <h2 className="text-2xl text-navy-900">Paket layanan</h2>
            {category.packages.length === 0 ? (
              <p className="mt-6 text-slate">
                Paket untuk bidang ini sedang disiapkan. Hubungi kami untuk konsultasi.
              </p>
            ) : (
              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {category.packages.map((p) => (
                  <PackageCard key={p.slug} href={`/layanan/${category.slug}/${p.slug}`} {...p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function CategorySkeleton() {
  return (
    <>
      <section className="border-b border-line bg-sand">
        <div className="container-page py-14 md:py-20">
          <div className="h-4 w-40 animate-pulse rounded bg-line" />
          <div className="mt-8 h-12 w-2/3 animate-pulse rounded bg-line" />
          <div className="mt-6 h-5 w-1/2 animate-pulse rounded bg-line" />
        </div>
      </section>
      <section className="min-h-[38rem] section">
        <div className="container-page">
          <CardGridSkeleton />
        </div>
      </section>
    </>
  );
}
