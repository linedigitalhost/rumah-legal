import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "@/lib/zod";

import { ArticleCard } from "@/components/public/article-cards";
import { ConsultCta } from "@/components/public/consult-cta";
import { PageHero } from "@/components/public/page-hero";
import { CardGridSkeleton } from "@/components/public/service-cards";
import { Button } from "@/components/ui/button";
import { clampPage } from "@/lib/pagination";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { listPublicArticleCategories, listPublishedArticles } from "@/server/services/articles";

export const metadata: Metadata = pageMetadata({
  title: "Artikel & Panduan",
  description:
    "Artikel edukasi hukum badan usaha, perizinan OSS, perpajakan, tata kelola bisnis, dan legalitas properti dari PT Rumah Legal Indonesia.",
  path: "/artikel",
});

const querySchema = z.object({
  kategori: z
    .string()
    .trim()
    .max(120)
    .regex(/^[a-z0-9-]*$/)
    .optional()
    .catch(undefined),
  halaman: z.coerce.number().int().optional().catch(1),
});

type Props = PageProps<"/artikel">;

export default function ArticlesPage({ searchParams }: Props) {
  return (
    <>
      <PageHero
        eyebrow="Wawasan & Edukasi"
        title="Artikel Hukum, Pajak & Properti"
        description="Pembahasan praktis mengenai pendirian usaha, perizinan, perpajakan, serta kepastian hukum transaksi properti di Indonesia."
        breadcrumbs={[{ label: "Artikel" }]}
      />

      <section className="section">
        <div className="container-page">
          <Suspense fallback={<CardGridSkeleton count={6} />}>
            <ArticleListContent searchParams={searchParams} />
          </Suspense>
        </div>
      </section>

      <ConsultCta />
    </>
  );
}

async function ArticleListContent({ searchParams }: Pick<Props, "searchParams">) {
  await connection();
  const raw = await searchParams;
  const parsed = querySchema.parse({
    kategori: typeof raw.kategori === "string" ? raw.kategori.toLowerCase() : undefined,
    halaman: typeof raw.halaman === "string" ? raw.halaman : undefined,
  });

  const activeCategory = parsed.kategori ?? "";
  const requestedPage = clampPage(parsed.halaman);

  const [categories, listing] = await Promise.all([
    listPublicArticleCategories(),
    listPublishedArticles({ categorySlug: activeCategory, page: requestedPage }),
  ]);

  function pageHref(pageNum: number, catSlug = activeCategory) {
    const params = new URLSearchParams();
    if (catSlug) params.set("kategori", catSlug);
    if (pageNum > 1) params.set("halaman", String(pageNum));
    const qs = params.toString();
    return qs ? `/artikel?${qs}` : "/artikel";
  }

  return (
    <div className="space-y-10">
      {categories.length > 0 && (
        <nav aria-label="Filter kategori artikel" className="flex flex-wrap gap-2">
          <Link
            href="/artikel"
            aria-current={!activeCategory ? "true" : undefined}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              !activeCategory
                ? "border-navy-900 bg-navy-900 text-ivory"
                : "border-line bg-white text-charcoal hover:border-gold-500",
            )}
          >
            Semua Artikel
          </Link>
          {categories.map((cat) => {
            const active = activeCategory === cat.slug;
            return (
              <Link
                key={cat.slug}
                href={pageHref(1, cat.slug)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "border-navy-900 bg-navy-900 text-ivory"
                    : "border-line bg-white text-charcoal hover:border-gold-500",
                )}
              >
                {cat.name}{" "}
                <span className={cn("ml-1 text-xs", active ? "text-gold-300" : "text-slate")}>
                  ({cat._count.articles})
                </span>
              </Link>
            );
          })}
        </nav>
      )}

      {listing.items.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-12 text-center">
          <h2 className="font-serif text-2xl text-navy-900">Belum Ada Artikel Terbit</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate">
            {activeCategory
              ? "Belum ada artikel yang diterbitkan pada kategori ini."
              : "Artikel edukasi hukum, pajak, dan properti sedang kami siapkan untuk Anda."}
          </p>
          {activeCategory && (
            <Button asChild variant="outline-navy" className="mt-6">
              <Link href="/artikel">Lihat Semua Artikel</Link>
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {listing.items.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>

          {listing.totalPages > 1 && (
            <nav
              aria-label="Navigasi halaman artikel"
              className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-sm"
            >
              <span className="text-slate tabular-nums">
                Halaman {listing.page} dari {listing.totalPages} ({listing.total} artikel)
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
