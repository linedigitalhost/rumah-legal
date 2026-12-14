import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Search } from "lucide-react";

import { ConsultCta } from "@/components/public/consult-cta";
import { PageHero } from "@/components/public/page-hero";
import { PropertyCard } from "@/components/public/property-cards";
import { CardGridSkeleton } from "@/components/public/service-cards";
import { Button } from "@/components/ui/button";
import { propertyListingTypeLabels, propertyTypeLabels } from "@/lib/labels";
import { pageMetadata } from "@/lib/seo";
import {
  PROPERTY_LISTING_TYPES,
  PROPERTY_TYPES,
  publicPropertyQuerySchema,
} from "@/lib/validation/property";
import { listPublicPropertyCities, listPublishedProperties } from "@/server/services/properties";

export const metadata: Metadata = pageMetadata({
  title: "Properti Dijual & Disewakan",
  description:
    "Daftar properti rumah, tanah, ruko, dan bangunan komersial dengan pendampingan legalitas sertifikat serta transaksi aman bersama PT Rumah Legal Indonesia.",
  path: "/properti",
});

type Props = PageProps<"/properti">;

export default function PropertiesPage({ searchParams }: Props) {
  return (
    <>
      <PageHero
        eyebrow="Properti & Real Estat"
        title="Properti Pilihan"
        description="Pilihan properti dijual dan disewakan dengan pendampingan pengecekan sertifikat serta pengurusan akta jual-beli yang tertib."
        breadcrumbs={[{ label: "Properti" }]}
      />

      <section className="section">
        <div className="container-page">
          <Suspense fallback={<CardGridSkeleton count={6} />}>
            <PropertyCatalogContent searchParams={searchParams} />
          </Suspense>
        </div>
      </section>

      <ConsultCta />
    </>
  );
}

async function PropertyCatalogContent({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  const raw = await searchParams;

  const query = publicPropertyQuerySchema.parse({
    q: typeof raw.q === "string" ? raw.q : undefined,
    kota: typeof raw.kota === "string" ? raw.kota : undefined,
    jenis: typeof raw.jenis === "string" ? raw.jenis : undefined,
    tipe: typeof raw.tipe === "string" ? raw.tipe : undefined,
    hargaMin: typeof raw.hargaMin === "string" ? raw.hargaMin : undefined,
    hargaMax: typeof raw.hargaMax === "string" ? raw.hargaMax : undefined,
    halaman: typeof raw.halaman === "string" ? raw.halaman : undefined,
  });

  const [cities, listing] = await Promise.all([
    listPublicPropertyCities(),
    listPublishedProperties(query),
  ]);

  const hasFilters = Boolean(
    query.q ||
    query.kota ||
    query.jenis ||
    query.tipe ||
    query.hargaMin !== null ||
    query.hargaMax !== null,
  );

  function pageHref(pageNum: number) {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.kota) params.set("kota", query.kota);
    if (query.jenis) params.set("jenis", query.jenis);
    if (query.tipe) params.set("tipe", query.tipe);
    if (query.hargaMin !== null) params.set("hargaMin", query.hargaMin.toString());
    if (query.hargaMax !== null) params.set("hargaMax", query.hargaMax.toString());
    if (pageNum > 1) params.set("halaman", String(pageNum));
    const qs = params.toString();
    return qs ? `/properti?${qs}` : "/properti";
  }

  return (
    <div className="space-y-10">
      <form
        method="get"
        action="/properti"
        className="grid gap-4 rounded-lg border border-line bg-white p-5 sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
      >
        <div className="sm:col-span-2">
          <label htmlFor="q" className="block text-xs font-medium text-slate">
            Kata kunci (lokasi / nama properti)
          </label>
          <div className="relative mt-1">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate"
            />
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={query.q}
              placeholder="Misal: Kayutangi, ruko, SHM…"
              className="w-full rounded-md border border-line bg-white py-2 pr-3 pl-9 text-sm text-charcoal focus:border-gold-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="kota" className="block text-xs font-medium text-slate">
            Kota / Wilayah
          </label>
          <select
            id="kota"
            name="kota"
            defaultValue={query.kota}
            className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-charcoal focus:border-gold-500 focus:outline-none"
          >
            <option value="">Semua Kota</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="jenis" className="block text-xs font-medium text-slate">
            Penawaran
          </label>
          <select
            id="jenis"
            name="jenis"
            defaultValue={query.jenis}
            className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-charcoal focus:border-gold-500 focus:outline-none"
          >
            <option value="">Semua</option>
            {PROPERTY_LISTING_TYPES.map((lt) => (
              <option key={lt} value={lt}>
                {propertyListingTypeLabels[lt]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tipe" className="block text-xs font-medium text-slate">
            Tipe Properti
          </label>
          <select
            id="tipe"
            name="tipe"
            defaultValue={query.tipe}
            className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-charcoal focus:border-gold-500 focus:outline-none"
          >
            <option value="">Semua Tipe</option>
            {PROPERTY_TYPES.map((pt) => (
              <option key={pt} value={pt}>
                {propertyTypeLabels[pt]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="hargaMin" className="block text-xs font-medium text-slate">
              Harga Min (Rp)
            </label>
            <input
              id="hargaMin"
              name="hargaMin"
              type="text"
              inputMode="numeric"
              defaultValue={query.hargaMin !== null ? query.hargaMin.toString() : ""}
              placeholder="0"
              className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-2 text-sm text-charcoal tabular-nums focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="hargaMax" className="block text-xs font-medium text-slate">
              Harga Maks (Rp)
            </label>
            <input
              id="hargaMax"
              name="hargaMax"
              type="text"
              inputMode="numeric"
              defaultValue={query.hargaMax !== null ? query.hargaMax.toString() : ""}
              placeholder="Tanpa batas"
              className="mt-1 w-full rounded-md border border-line bg-white px-2.5 py-2 text-sm text-charcoal tabular-nums focus:border-gold-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-6">
          <Button type="submit" size="sm">
            Cari Properti
          </Button>
          {hasFilters && (
            <Button asChild variant="outline-navy" size="sm">
              <Link href="/properti">Reset Filter</Link>
            </Button>
          )}
          <span className="ml-auto text-xs text-slate tabular-nums">
            {listing.total} properti tersedia
          </span>
        </div>
      </form>

      {listing.items.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-12 text-center">
          <h2 className="font-serif text-2xl text-navy-900">Belum Ada Properti Ditemukan</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate">
            {hasFilters
              ? "Tidak ada listing yang sesuai dengan kriteria pencarian Anda. Silakan ubah filter atau reset pencarian."
              : "Listing properti sedang disiapkan oleh tim kami. Hubungi kami apabila Anda membutuhkan pencarian atau pengecekan legalitas properti."}
          </p>
          {hasFilters && (
            <Button asChild variant="outline-navy" className="mt-6">
              <Link href="/properti">Tampilkan Semua Properti</Link>
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {listing.items.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>

          {listing.totalPages > 1 && (
            <nav
              aria-label="Navigasi halaman properti"
              className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-sm"
            >
              <span className="text-slate tabular-nums">
                Halaman {listing.page} dari {listing.totalPages} ({listing.total} properti)
              </span>
              <div className="flex items-center gap-2">
                {listing.page > 1 && (
                  <Button asChild variant="outline-navy" size="sm">
                    <Link href={pageHref(listing.page - 1)}>Sebelumnya</Link>
                  </Button>
                )}
                {listing.page < listing.totalPages && (
                  <Button asChild variant="outline-navy" size="sm">
                    <Link href={pageHref(listing.page + 1)}>Berikutnya</Link>
                  </Button>
                )}
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
