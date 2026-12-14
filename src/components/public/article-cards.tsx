import { ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";

import { publicImageUrl } from "@/lib/files";
const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

export type PublicArticleCardItem = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImageId: string | null;
  publishedAt: Date | null;
  category: { slug: string; name: string } | null;
  author?: { name: string } | null;
};

export function ArticleCard({ article }: { article: PublicArticleCardItem }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-line bg-white transition-colors duration-300 hover:border-gold-500">
      <Link
        href={`/artikel/${article.slug}`}
        className="block aspect-16/10 overflow-hidden bg-navy-900"
      >
        {article.coverImageId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={publicImageUrl(article.coverImageId, "thumb")}
            alt={article.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-navy-900 to-navy-700 px-6 text-center">
            <BookOpen aria-hidden className="size-8 text-gold-300" />
            <span className="mt-2 font-serif text-xs tracking-wider text-gold-300 uppercase">
              Rumah Legal Indonesia
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {article.category && (
            <span className="rounded-full bg-ivory px-2.5 py-0.5 font-medium text-gold-700">
              {article.category.name}
            </span>
          )}
          {article.publishedAt && (
            <time dateTime={article.publishedAt.toISOString()} className="text-slate">
              {dateFormat.format(article.publishedAt)}
            </time>
          )}
        </div>

        <h2 className="mt-3 font-serif text-xl leading-snug text-navy-900">
          <Link href={`/artikel/${article.slug}`} className="hover:text-navy-700 hover:underline">
            {article.title}
          </Link>
        </h2>

        <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-slate">
          {article.excerpt}
        </p>

        <div className="mt-5 border-t border-line/70 pt-4">
          <Link
            href={`/artikel/${article.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-900 transition-colors group-hover:text-gold-700"
          >
            Baca selengkapnya
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
