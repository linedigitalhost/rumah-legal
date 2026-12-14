import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, Pencil, Plus, Star } from "lucide-react";

import { TogglePackageButton } from "@/components/admin/services/toggle-package-button";
import { ServiceIcon } from "@/components/public/service-cards";
import { Button } from "@/components/ui/button";
import { packagePriceLabel } from "@/lib/money";
import { requireRole } from "@/server/auth/session";
import { CATALOG_MANAGERS, listAdminCatalog } from "@/server/services/catalog-admin.service";

export const metadata: Metadata = { title: "Kelola Layanan" };

export default function AdminServicesPage() {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="heading-section text-3xl text-navy-900">Kelola Layanan</h1>
          <p className="mt-1.5 text-sm text-slate">
            Atur kategori, harga mulai, status tampil, dan syarat dokumen untuk website publik.
          </p>
        </div>
        <Button asChild size="cta">
          <Link href="/admin/layanan/paket/baru">
            <Plus aria-hidden className="size-4" />
            Tambah Paket
          </Link>
        </Button>
      </div>

      <Suspense fallback={<p className="text-sm text-slate">Memuat daftar layanan…</p>}>
        <ServicesCatalog />
      </Suspense>
    </div>
  );
}

async function ServicesCatalog() {
  await requireRole(CATALOG_MANAGERS, "/admin/layanan");
  const categories = await listAdminCatalog();

  const totalCategories = categories.length;
  const activeCategories = categories.filter((c) => c.isActive).length;
  const allPackages = categories.flatMap((c) => c.packages);
  const totalPackages = allPackages.length;
  const activePackages = allPackages.filter((p) => p.isActive).length;
  const featuredPackages = allPackages.filter((p) => p.isFeatured && p.isActive).length;

  return (
    <>
      <dl className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-white p-5">
          <dt className="text-sm text-slate">Kategori aktif</dt>
          <dd className="mt-2 text-2xl font-semibold text-navy-900 tabular-nums">
            {activeCategories} / {totalCategories}
          </dd>
        </div>
        <div className="rounded-lg border border-line bg-white p-5">
          <dt className="text-sm text-slate">Paket layanan aktif</dt>
          <dd className="mt-2 text-2xl font-semibold text-navy-900 tabular-nums">
            {activePackages} / {totalPackages}
          </dd>
        </div>
        <div className="rounded-lg border border-line bg-white p-5">
          <dt className="text-sm text-slate">Paket unggulan aktif</dt>
          <dd className="mt-2 text-2xl font-semibold text-navy-900 tabular-nums">
            {featuredPackages}
          </dd>
        </div>
      </dl>

      {categories.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-8 text-center text-sm text-slate">
          Belum ada kategori layanan di database.
        </div>
      ) : (
        <div className="space-y-6">
          {categories.map((category) => (
            <section
              key={category.id}
              aria-labelledby={`cat-${category.id}`}
              className="overflow-hidden rounded-lg border border-line bg-white"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-ivory/50 px-5 py-4">
                <div className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full border border-gold-300 bg-white text-gold-700">
                    <ServiceIcon name={category.icon} className="size-5" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 id={`cat-${category.id}`} className="text-xl text-navy-900">
                        {category.name}
                      </h2>
                      {category.kbli && (
                        <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-medium text-navy-700 tabular-nums">
                          KBLI {category.kbli}
                        </span>
                      )}
                      <span
                        className={
                          category.isActive
                            ? "rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success-text"
                            : "rounded-full bg-sand px-2.5 py-0.5 text-xs font-medium text-slate"
                        }
                      >
                        {category.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                      <span className="text-xs text-slate tabular-nums">
                        Urutan {category.sortOrder}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate">{category.summary}</p>
                    <p className="mt-1 font-mono text-xs text-slate">/layanan/{category.slug}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {category.isActive && (
                    <Button asChild size="sm" variant="ghost">
                      <Link href={`/layanan/${category.slug}`} target="_blank">
                        <ExternalLink aria-hidden className="size-3.5" />
                        Publik
                      </Link>
                    </Button>
                  )}
                  <Button asChild size="sm" variant="outline-navy">
                    <Link href={`/admin/layanan/kategori/${category.id}`}>
                      <Pencil aria-hidden className="size-3.5" />
                      Ubah Kategori
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="outline-navy">
                    <Link href={`/admin/layanan/paket/baru?kategori=${category.id}`}>
                      <Plus aria-hidden className="size-3.5" />
                      Tambah Paket
                    </Link>
                  </Button>
                </div>
              </div>

              {category.packages.length === 0 ? (
                <p className="px-5 py-6 text-sm text-slate">
                  Belum ada paket layanan pada kategori ini.
                </p>
              ) : (
                <>
                  <ul className="divide-y divide-line md:hidden">
                    {category.packages.map((pkg) => {
                      const price = packagePriceLabel(pkg.priceFrom);
                      return (
                        <li
                          key={pkg.id}
                          className={pkg.isActive ? "space-y-3 p-4" : "space-y-3 bg-ivory/40 p-4"}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                href={`/admin/layanan/paket/${pkg.id}`}
                                className="font-medium text-navy-900 hover:underline"
                              >
                                {pkg.name}
                              </Link>
                              <p className="mt-0.5 font-mono text-xs text-slate">/{pkg.slug}</p>
                            </div>
                            <PackageBadges isActive={pkg.isActive} isFeatured={pkg.isFeatured} />
                          </div>
                          <dl className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <dt className="text-slate">Harga mulai</dt>
                              <dd className="mt-0.5 font-medium text-navy-900 tabular-nums">
                                {price.value}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-slate">Syarat dokumen</dt>
                              <dd className="mt-0.5 text-charcoal tabular-nums">
                                {pkg._count.requirements} syarat
                              </dd>
                            </div>
                            {pkg.estimatedDays && (
                              <div className="col-span-2">
                                <dt className="text-slate">Estimasi</dt>
                                <dd className="mt-0.5 text-charcoal">{pkg.estimatedDays}</dd>
                              </div>
                            )}
                          </dl>
                          <PackageActions pkg={pkg} align="start" />
                        </li>
                      );
                    })}
                  </ul>

                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-line text-xs text-slate uppercase">
                        <tr>
                          <th scope="col" className="px-5 py-3 font-medium">
                            Paket
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                            Harga Mulai
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                            Estimasi
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                            Syarat
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                            Status
                          </th>
                          <th scope="col" className="px-5 py-3 text-right font-medium">
                            Aksi
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {category.packages.map((pkg) => {
                          const price = packagePriceLabel(pkg.priceFrom);
                          return (
                            <tr key={pkg.id} className={pkg.isActive ? undefined : "bg-ivory/40"}>
                              <td className="px-5 py-4 align-top">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Link
                                    href={`/admin/layanan/paket/${pkg.id}`}
                                    className="font-medium text-navy-900 hover:underline"
                                  >
                                    {pkg.name}
                                  </Link>
                                  {pkg.isFeatured && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2 py-0.5 text-xs font-medium text-gold-800">
                                      <Star aria-hidden className="size-3" />
                                      Unggulan
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 font-mono text-xs text-slate">/{pkg.slug}</p>
                              </td>
                              <td className="px-4 py-4 align-top whitespace-nowrap tabular-nums">
                                <span className="font-medium text-navy-900">{price.value}</span>
                                {pkg.priceNote && (
                                  <span className="mt-0.5 block max-w-[14rem] truncate text-xs text-slate">
                                    {pkg.priceNote}
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-4 align-top text-slate">
                                {pkg.estimatedDays ?? "—"}
                              </td>
                              <td className="px-4 py-4 align-top whitespace-nowrap tabular-nums">
                                {pkg._count.requirements} syarat
                              </td>
                              <td className="px-4 py-4 align-top whitespace-nowrap">
                                <PackageStatusBadge isActive={pkg.isActive} />
                              </td>
                              <td className="px-5 py-4 text-right align-top whitespace-nowrap">
                                <PackageActions pkg={pkg} align="end" />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function PackageStatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={
        isActive
          ? "rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success-text"
          : "rounded-full bg-sand px-2.5 py-0.5 text-xs font-medium text-slate"
      }
    >
      {isActive ? "Aktif" : "Nonaktif"}
    </span>
  );
}

function PackageBadges({ isActive, isFeatured }: { isActive: boolean; isFeatured: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {isFeatured && (
        <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2 py-0.5 text-xs font-medium text-gold-800">
          <Star aria-hidden className="size-3" />
          Unggulan
        </span>
      )}
      <PackageStatusBadge isActive={isActive} />
    </div>
  );
}

function PackageActions({
  pkg,
  align,
}: {
  pkg: { id: string; name: string; isActive: boolean };
  align: "start" | "end";
}) {
  return (
    <div
      className={
        align === "end" ? "inline-flex items-start gap-2" : "flex flex-wrap items-start gap-2 pt-1"
      }
    >
      <Button asChild size="sm" variant="outline-navy">
        <Link href={`/admin/layanan/paket/${pkg.id}`}>Ubah & Syarat</Link>
      </Button>
      <TogglePackageButton packageId={pkg.id} packageName={pkg.name} isActive={pkg.isActive} />
    </div>
  );
}
