import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, Calendar, User } from "lucide-react";

import { ArticleCard } from "@/components/public/article-cards";
import { ConsultCta } from "@/components/public/consult-cta";
import { PageHero } from "@/components/public/page-hero";
import { CardGridSkeleton } from "@/components/public/service-cards";
import { JsonLd } from "@/components/shared/json-ld";
import { publicImageUrl } from "@/lib/files";
import { pageMetadata } from "@/lib/seo";
import { articleLd, breadcrumbLd } from "@/lib/structured-data";
import {
  getPublishedArticleBySlug,
  listRelatedPublishedArticles,
} from "@/server/services/articles";

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

type Props = PageProps<"/artikel/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) notFound();

  return pageMetadata({
    title: article.seoTitle ?? article.title,
    description: article.seoDescription ?? article.excerpt,
    path: `/artikel/${article.slug}`,
    type: "article",
    publishedTime: article.publishedAt?.toISOString(),
    modifiedTime: article.updatedAt.toISOString(),
    image: article.coverImageId
      ? { url: `/api/files/${article.coverImageId}`, alt: article.title }
      : undefined,
  });
}

export default function ArticleDetailPage({ params }: Props) {
  return (
    <>
      <Suspense fallback={<ArticleSkeleton />}>
        <ArticleDetailContent params={params} />
      </Suspense>
      <ConsultCta />
    </>
  );
}

async function ArticleDetailContent({ params }: Pick<Props, "params">) {
  await connection();
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) notFound();

  const related = await listRelatedPublishedArticles({
    excludeId: article.id,
    categoryId: article.category?.id ?? null,
  });

  const path = `/artikel/${article.slug}`;
  const breadcrumbs = article.category
    ? [
        { href: "/artikel", label: "Artikel" },
        { href: `/artikel?kategori=${article.category.slug}`, label: article.category.name },
        { label: article.title },
      ]
    : [{ href: "/artikel", label: "Artikel" }, { label: article.title }];

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd(breadcrumbs, path),
          articleLd({
            title: article.seoTitle ?? article.title,
            description: article.seoDescription ?? article.excerpt,
            path,
            imageUrl: article.coverImageId ? `/api/files/${article.coverImageId}` : null,
            authorName: article.author.name,
            publishedAt: article.publishedAt,
            updatedAt: article.updatedAt,
            categoryName: article.category?.name,
          }),
        ]}
      />

      <PageHero
        eyebrow={article.category ? `Artikel · ${article.category.name}` : "Artikel"}
        title={article.title}
        description={article.excerpt}
        breadcrumbs={breadcrumbs}
      />

      <article className="section">
        <div className="container-page max-w-4xl">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line pb-5 text-sm text-slate">
            <span className="inline-flex items-center gap-2">
              <User aria-hidden className="size-4 text-gold-700" />
              {article.author.name}
            </span>
            {article.publishedAt && (
              <span className="inline-flex items-center gap-2">
                <Calendar aria-hidden className="size-4 text-gold-700" />
                <time dateTime={article.publishedAt.toISOString()}>
                  {dateFormat.format(article.publishedAt)}
                </time>
              </span>
            )}
          </div>

          {article.coverImageId && (
            <figure className="mt-8 overflow-hidden rounded-lg border border-line bg-ivory/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={publicImageUrl(article.coverImageId, "thumb")}
                srcSet={`${publicImageUrl(article.coverImageId, "thumb")} 640w, ${publicImageUrl(article.coverImageId)} 1200w`}
                sizes="(max-width: 768px) 100vw, 896px"
                width={1200}
                height={675}
                fetchPriority="high"
                decoding="async"
                alt={article.title}
                className="aspect-16/9 max-h-[460px] w-full object-cover"
              />
            </figure>
          )}

          {/* contentHtml telah dirender & disanitasi ketat di server lewat article-content.ts */}
          <div
            className="mt-8 space-y-4 text-base leading-[1.8] text-charcoal [&_a]:font-medium [&_a]:text-navy-700 [&_a]:underline hover:[&_a]:text-gold-700 [&_blockquote]:my-6 [&_blockquote]:border-l-2 [&_blockquote]:border-gold-500 [&_blockquote]:bg-ivory/50 [&_blockquote]:py-2 [&_blockquote]:pl-5 [&_blockquote]:text-navy-700 [&_blockquote]:italic [&_code]:rounded [&_code]:bg-ivory [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-sm [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:text-navy-900 [&_h3]:mt-7 [&_h3]:mb-2.5 [&_h3]:font-serif [&_h3]:text-xl [&_h3]:text-navy-900 [&_h4]:mt-6 [&_h4]:mb-2 [&_h4]:font-serif [&_h4]:text-lg [&_h4]:text-navy-900 [&_hr]:my-8 [&_hr]:border-line [&_img]:my-6 [&_img]:max-h-[440px] [&_img]:w-auto [&_img]:max-w-full [&_img]:rounded-md [&_img]:border [&_img]:border-line [&_li]:my-1.5 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-4 [&_pre]:my-5 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-navy-900 [&_pre]:p-4 [&_pre]:text-xs [&_pre]:text-ivory [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-6"
            dangerouslySetInnerHTML={{ __html: article.contentHtml }}
          />

          <div className="mt-12 border-t border-line pt-6">
            <Link
              href="/artikel"
              className="inline-flex items-center gap-2 text-sm font-medium text-navy-700 hover:underline"
            >
              <ArrowLeft aria-hidden className="size-4" />
              Kembali ke daftar artikel
            </Link>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="border-t border-line bg-ivory/60 section">
          <div className="container-page">
            <h2 className="heading-section text-2xl text-navy-900">Artikel Terkait</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ArticleCard key={item.id} article={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

function ArticleSkeleton() {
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
        <div className="container-page max-w-4xl space-y-6">
          <div className="h-64 animate-pulse rounded-lg bg-ivory" />
          <CardGridSkeleton count={3} />
        </div>
      </div>
    </>
  );
}
