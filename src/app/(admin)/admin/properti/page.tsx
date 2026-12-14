import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pencil, Plus, Search, Star } from "lucide-react";

import { TogglePropertyPublishButton } from "@/components/admin/properties/toggle-property-publish-button";
import { Button } from "@/components/ui/button";
import type { PropertyListingType, PropertyType } from "@/generated/prisma/client";
import {
  propertyListingTypeLabels,
  propertyStatusBadgeClasses,
  propertyStatusLabels,
  propertyTypeLabels,
} from "@/lib/labels";
import { formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";
import { PROPERTY_LISTING_TYPES, PROPERTY_TYPES } from "@/lib/validation/property";
import { requireRole } from "@/server/auth/session";
import { listAdminProperties, PROPERTY_MANAGERS } from "@/server/services/property-admin.service";

export const metadata: Metadata = { title: "Kelola Properti" };

type Props = PageProps<"/admin/properti">;

export default function AdminPropertiesPage({ searchParams }: Props) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="heading-section text-3xl text-navy-900">Kelola Properti</h1>
          <p className="mt-1.5 text-sm text-slate">
            Tambah listing jual-beli/sewa, kelola galeri foto WebP, dan atur status publikasi.
          </p>
        </div>
        <Button asChild size="cta">
          <Link href="/admin/properti/baru">
            <Plus aria-hidden className="size-4" />
            Tambah Properti
          </Link>
        </Button>
      </div>

      <Suspense fallback={<p className="text-sm text-slate">Memuat daftar properti…</p>}>
        <PropertyListContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PropertyListContent({ searchParams }: Pick<Props, "searchParams">) {
  await requireRole(PROPERTY_MANAGERS, "/admin/properti");
  const { q, status, jenis, tipe, page } = await searchParams;

  const query = typeof q === "string" ? q.trim() : "";
  const statusFilter =
    status === "terbit" ? "published" : status === "draf" ? "draft" : ("all" as const);
  const listingType =
    typeof jenis === "string" && (PROPERTY_LISTING_TYPES as readonly string[]).includes(jenis)
      ? (jenis as PropertyListingType)
      : "";
  const propertyType =
    typeof tipe === "string" && (PROPERTY_TYPES as readonly string[]).includes(tipe)
      ? (tipe as PropertyType)
      : "";
  const pageNum = Math.max(1, Number.parseInt(typeof page === "string" ? page : "1", 10) || 1);

  const data = await listAdminProperties({
    q: query,
    status: statusFilter,
    listingType,
    propertyType,
    page: pageNum,
  });

  function buildUrl(overrides: Record<string, string | null | undefined>) {
    const params = new URLSearchParams();
    const nq = "q" in overrides ? overrides.q : query;
    const ns =
      "status" in overrides
        ? overrides.status
        : statusFilter === "published"
          ? "terbit"
          : statusFilter === "draft"
            ? "draf"
            : "";
    const nj = "jenis" in overrides ? overrides.jenis : listingType;
    const nt = "tipe" in overrides ? overrides.tipe : propertyType;
    const np = "page" in overrides ? overrides.page : String(data.page);

    if (nq) params.set("q", nq);
    if (ns) params.set("status", ns);
    if (nj) params.set("jenis", nj);
    if (nt) params.set("tipe", nt);
    if (np && np !== "1") params.set("page", np);
    const qs = params.toString();
    return qs ? `/admin/properti?${qs}` : "/admin/properti";
  }

  return (
    <div className="space-y-6">
      <dl className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-white p-5">
          <dt className="text-sm text-slate">Total properti</dt>
          <dd className="mt-2 text-2xl font-semibold text-navy-900 tabular-nums">
            {data.counts.all}
          </dd>
        </div>
        <div className="rounded-lg border border-line bg-white p-5">
          <dt className="text-sm text-slate">Terbit</dt>
          <dd className="mt-2 text-2xl font-semibold text-success-text tabular-nums">
            {data.counts.published}
          </dd>
        </div>
        <div className="rounded-lg border border-line bg-white p-5">
          <dt className="text-sm text-slate">Draf</dt>
          <dd className="mt-2 text-2xl font-semibold text-navy-700 tabular-nums">
            {data.counts.draft}
          </dd>
        </div>
      </dl>

      <form
        method="get"
        action="/admin/properti"
        className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-white p-4"
      >
        <div className="min-w-48 flex-1">
          <label htmlFor="q" className="block text-xs font-medium text-slate">
            Cari judul, kota, kecamatan, atau slug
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
              defaultValue={query}
              placeholder="Ketik kata kunci…"
              className="w-full rounded-md border border-line bg-white py-2 pr-3 pl-9 text-sm text-charcoal focus:border-gold-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="w-full sm:w-40">
          <label htmlFor="jenis" className="block text-xs font-medium text-slate">
            Penawaran
          </label>
          <select
            id="jenis"
            name="jenis"
            defaultValue={listingType}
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

        <div className="w-full sm:w-44">
          <label htmlFor="tipe" className="block text-xs font-medium text-slate">
            Tipe Properti
          </label>
          <select
            id="tipe"
            name="tipe"
            defaultValue={propertyType}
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

        <div className="w-full sm:w-40">
          <label htmlFor="status" className="block text-xs font-medium text-slate">
            Publikasi
          </label>
          <select
            id="status"
            name="status"
            defaultValue={
              statusFilter === "published" ? "terbit" : statusFilter === "draft" ? "draf" : ""
            }
            className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-charcoal focus:border-gold-500 focus:outline-none"
          >
            <option value="">Semua Status</option>
            <option value="terbit">Terbit</option>
            <option value="draf">Draf</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button type="submit" variant="default" size="sm">
            Terapkan
          </Button>
          {(query || statusFilter !== "all" || listingType || propertyType) && (
            <Button asChild variant="outline-navy" size="sm">
              <Link href="/admin/properti">Reset</Link>
            </Button>
          )}
        </div>
      </form>

      {data.items.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-10 text-center">
          <p className="text-sm text-slate">Belum ada listing properti yang cocok.</p>
          <Button asChild size="cta" className="mt-5">
            <Link href="/admin/properti/baru">Tambah Listing Pertama</Link>
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-white">
          <ul className="divide-y divide-line">
            {data.items.map((prop) => {
              const cover = prop.images[0];
              return (
                <li
                  key={prop.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/files/${cover.fileId}`}
                        alt={cover.alt ?? prop.title}
                        className="hidden h-20 w-28 shrink-0 rounded-md border border-line object-cover sm:block"
                      />
                    ) : (
                      <div
                        aria-hidden
                        className="hidden h-20 w-28 shrink-0 items-center justify-center rounded-md border border-line bg-ivory/70 text-[10px] text-slate sm:flex"
                      >
                        Belum Ada Foto
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-medium",
                            prop.isPublished
                              ? "bg-success-soft text-success-text"
                              : "bg-ivory text-slate",
                          )}
                        >
                          {prop.isPublished ? "Terbit" : "Draf"}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-medium",
                            propertyStatusBadgeClasses[prop.status],
                          )}
                        >
                          {propertyStatusLabels[prop.status]}
                        </span>
                        <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-navy-700">
                          {propertyListingTypeLabels[prop.listingType]} ·{" "}
                          {propertyTypeLabels[prop.propertyType]}
                        </span>
                        {prop.isFeatured && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-medium text-gold-800">
                            <Star aria-hidden className="size-3 fill-current" />
                            Unggulan
                          </span>
                        )}
                      </div>

                      <h2 className="mt-1.5 font-serif text-lg font-semibold text-navy-900">
                        <Link href={`/admin/properti/${prop.id}`} className="hover:underline">
                          {prop.title}
                        </Link>
                      </h2>

                      <p className="mt-1 text-sm font-medium text-gold-700 tabular-nums">
                        {formatRupiah(prop.price)}
                        {prop.listingType === "RENT" && prop.pricePeriod
                          ? ` / ${prop.pricePeriod}`
                          : ""}
                      </p>

                      <p className="mt-1 text-xs text-slate">
                        {prop.district ? `${prop.district}, ` : ""}
                        {prop.city} · {prop._count.images} foto ·{" "}
                        <span className="font-mono">/{prop.slug}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                    <TogglePropertyPublishButton
                      propertyId={prop.id}
                      isPublished={prop.isPublished}
                    />
                    <Button asChild variant="outline-navy" size="sm">
                      <Link href={`/admin/properti/${prop.id}`}>
                        <Pencil aria-hidden className="size-3.5" />
                        Kelola
                      </Link>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-line bg-ivory/40 px-5 py-3 text-sm">
              <span className="text-slate tabular-nums">
                Halaman {data.page} dari {data.totalPages} ({data.total} properti)
              </span>
              <div className="flex items-center gap-2">
                {data.page > 1 && (
                  <Button asChild variant="outline-navy" size="sm">
                    <Link href={buildUrl({ page: String(data.page - 1) })}>Sebelumnya</Link>
                  </Button>
                )}
                {data.page < data.totalPages && (
                  <Button asChild variant="outline-navy" size="sm">
                    <Link href={buildUrl({ page: String(data.page + 1) })}>Berikutnya</Link>
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
