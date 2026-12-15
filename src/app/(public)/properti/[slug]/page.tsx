import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, MapPin, ShieldCheck } from "lucide-react";

import { ConsultCta } from "@/components/public/consult-cta";
import { PageHero } from "@/components/public/page-hero";
import { PropertyGalleryViewer } from "@/components/public/property-gallery-viewer";
import { JsonLd } from "@/components/shared/json-ld";
import { SafeMarkdown } from "@/components/shared/safe-markdown";
import { Button } from "@/components/ui/button";
import {
  propertyListingTypeLabels,
  propertyStatusBadgeClasses,
  propertyStatusLabels,
  propertyTypeLabels,
} from "@/lib/labels";
import { formatRupiah } from "@/lib/money";
import { stripMarkdown } from "@/lib/plain-text";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbLd, propertyLd } from "@/lib/structured-data";
import { cn } from "@/lib/utils";
import { getPublishedPropertyBySlug } from "@/server/services/properties";

type Props = PageProps<"/properti/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const property = await getPublishedPropertyBySlug(slug);
  if (!property) notFound();

  const area = property.district ? `${property.district}, ${property.city}` : property.city;
  const priceText = formatRupiah(property.price);
  const cover = property.images[0];

  return pageMetadata({
    title: `${property.title} — ${area}`,
    description: `${propertyListingTypeLabels[property.listingType]} · ${propertyTypeLabels[property.propertyType]} · ${priceText} · ${area}.`,
    path: `/properti/${property.slug}`,
    image: cover
      ? { url: `/api/files/${cover.fileId}`, alt: cover.alt ?? property.title }
      : undefined,
  });
}

export default function PropertyDetailPage({ params }: Props) {
  return (
    <>
      <Suspense fallback={<PropertyDetailSkeleton />}>
        <PropertyDetailContent params={params} />
      </Suspense>
      <ConsultCta title="Tertarik atau ingin survei lokasi?" />
    </>
  );
}

async function PropertyDetailContent({ params }: Pick<Props, "params">) {
  await connection();
  const { slug } = await params;
  const property = await getPublishedPropertyBySlug(slug);
  if (!property) notFound();

  const area = property.district ? `${property.district}, ${property.city}` : property.city;
  const path = `/properti/${property.slug}`;
  const breadcrumbs = [{ href: "/properti", label: "Properti" }, { label: property.title }];
  const cover = property.images[0];

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd(breadcrumbs, path),
          propertyLd({
            title: property.title,
            description: stripMarkdown(property.description).slice(0, 300),
            path,
            imageUrl: cover ? `/api/files/${cover.fileId}` : null,
            price: property.price,
            city: property.city,
            district: property.district,
            status: property.status,
          }),
        ]}
      />

      <PageHero
        eyebrow={`${propertyListingTypeLabels[property.listingType]} · ${propertyTypeLabels[property.propertyType]}`}
        title={property.title}
        description={`Lokasi: ${area} (kecamatan & kota; alamat persis diberikan setelah konfirmasi jadwal survei).`}
        breadcrumbs={breadcrumbs}
      />

      <section className="section">
        <div className="container-page">
          <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
            <div className="space-y-8">
              <PropertyGalleryViewer title={property.title} images={property.images} />

              <div className="rounded-lg border border-line bg-white p-6 md:p-8">
                <h2 className="font-serif text-2xl text-navy-900">Deskripsi Properti</h2>
                <SafeMarkdown text={property.description} className="mt-4 space-y-4" />
              </div>
            </div>

            <aside className="space-y-6">
              <div className="rounded-lg border border-line bg-white p-6 md:p-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-navy-900 px-2.5 py-1 text-xs font-medium text-ivory">
                    {propertyListingTypeLabels[property.listingType]}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-medium",
                      propertyStatusBadgeClasses[property.status],
                    )}
                  >
                    {propertyStatusLabels[property.status]}
                  </span>
                </div>

                <p className="mt-4 text-3xl font-semibold text-gold-700 tabular-nums">
                  {formatRupiah(property.price)}
                  {property.listingType === "RENT" && property.pricePeriod
                    ? ` / ${property.pricePeriod}`
                    : ""}
                </p>

                <p className="mt-3 flex items-center gap-2 text-sm text-charcoal">
                  <MapPin aria-hidden className="size-4 shrink-0 text-gold-700" />
                  <span>{area}</span>
                </p>

                <dl className="mt-6 divide-y divide-line border-t border-line text-sm">
                  <SpecRow
                    label="Tipe Properti"
                    value={propertyTypeLabels[property.propertyType]}
                  />
                  {property.certificate && (
                    <SpecRow label="Sertifikat" value={property.certificate} />
                  )}
                  {property.landAreaM2 !== null && (
                    <SpecRow label="Luas Tanah" value={`${property.landAreaM2} m²`} />
                  )}
                  {property.buildingAreaM2 !== null && (
                    <SpecRow label="Luas Bangunan" value={`${property.buildingAreaM2} m²`} />
                  )}
                  {property.bedrooms !== null && (
                    <SpecRow label="Kamar Tidur" value={String(property.bedrooms)} />
                  )}
                  {property.bathrooms !== null && (
                    <SpecRow label="Kamar Mandi" value={String(property.bathrooms)} />
                  )}
                </dl>

                <div className="mt-6 flex items-start gap-2.5 rounded-md border border-line bg-ivory/60 p-3.5 text-xs leading-relaxed text-slate">
                  <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-700" />
                  <span>
                    Demi privasi pemilik, alamat lengkap dan titik lokasi rinci hanya disampaikan
                    secara langsung saat penjadwalan survei resmi.
                  </span>
                </div>

                <Button asChild size="cta" className="mt-6 w-full justify-center">
                  <Link href={`/kontak?topik=${encodeURIComponent(`Properti: ${property.title}`)}`}>
                    Hubungi Tim Properti
                  </Link>
                </Button>
              </div>
            </aside>
          </div>

          <div className="mt-10 border-t border-line pt-6">
            <Link
              href="/properti"
              className="inline-flex items-center gap-2 text-sm font-medium text-navy-700 hover:underline"
            >
              <ArrowLeft aria-hidden className="size-4" />
              Kembali ke daftar properti
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-slate">{label}</dt>
      <dd className="font-medium text-navy-900 tabular-nums">{value}</dd>
    </div>
  );
}

function PropertyDetailSkeleton() {
  return (
    <>
      <section className="border-b border-line bg-sand">
        <div className="container-page py-14 md:py-20">
          <div className="h-4 w-40 animate-pulse rounded bg-line" />
          <div className="mt-6 h-11 w-3/4 animate-pulse rounded bg-line" />
          <div className="mt-4 h-5 w-1/2 animate-pulse rounded bg-line" />
        </div>
      </section>
      <div className="min-h-[38rem] section">
        <div className="container-page space-y-6">
          <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div className="aspect-16/10 animate-pulse rounded-lg bg-ivory" />
            <div className="h-80 animate-pulse rounded-lg bg-ivory" />
          </div>
        </div>
      </div>
    </>
  );
}
