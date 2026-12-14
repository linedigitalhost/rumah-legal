import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pencil, Plus, Search } from "lucide-react";

import { ContentNav } from "@/components/admin/content/content-nav";
import { TogglePublishButton } from "@/components/admin/content/toggle-publish-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { requireRole } from "@/server/auth/session";
import { ARTICLE_MANAGERS, listAdminArticles } from "@/server/services/article-admin.service";

export const metadata: Metadata = { title: "Kelola Konten & Artikel" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Makassar",
});

type Props = PageProps<"/admin/konten">;

export default function AdminContentPage({ searchParams }: Props) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="heading-section text-3xl text-navy-900">Kelola Konten</h1>
          <p className="mt-1.5 text-sm text-slate">
            Tulis, sunting, dan terbitkan artikel edukasi hukum, pajak, dan properti.
          </p>
        </div>
        <Button asChild size="cta">
          <Link href="/admin/konten/artikel/baru">
            <Plus aria-hidden className="size-4" />
            Tulis Artikel
          </Link>
        </Button>
      </div>

      <ContentNav active="artikel" />

      <Suspense fallback={<p className="text-sm text-slate">Memuat daftar artikel…</p>}>
        <ArticleListContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ArticleListContent({ searchParams }: Pick<Props, "searchParams">) {
  await requireRole(ARTICLE_MANAGERS, "/admin/konten");
  const { q, status, kategori, page } = await searchParams;

  const query = typeof q === "string" ? q.trim() : "";
  const statusFilter =
    status === "terbit" ? "published" : status === "draf" ? "draft" : ("all" as const);
  const categoryId = typeof kategori === "string" ? kategori.trim() : "";
  const pageNum = Math.max(1, Number.parseInt(typeof page === "string" ? page : "1", 10) || 1);

  const data = await listAdminArticles({
    q: query,
    status: statusFilter,
    categoryId,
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
    const nk = "kategori" in overrides ? overrides.kategori : categoryId;
    const np = "page" in overrides ? overrides.page : String(data.page);

    if (nq) params.set("q", nq);
    if (ns) params.set("status", ns);
    if (nk) params.set("kategori", nk);
    if (np && np !== "1") params.set("page", np);
    const qs = params.toString();
    return qs ? `/admin/konten?${qs}` : "/admin/konten";
  }

  return (
    <div className="space-y-6">
      <dl className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-white p-5">
          <dt className="text-sm text-slate">Total artikel</dt>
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
        action="/admin/konten"
        className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-white p-4"
      >
        <div className="min-w-52 flex-1">
          <label htmlFor="q" className="block text-xs font-medium text-slate">
            Cari judul atau slug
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

        <div className="w-full sm:w-44">
          <label htmlFor="status" className="block text-xs font-medium text-slate">
            Status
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

        <div className="w-full sm:w-52">
          <label htmlFor="kategori" className="block text-xs font-medium text-slate">
            Kategori
          </label>
          <select
            id="kategori"
            name="kategori"
            defaultValue={categoryId}
            className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-charcoal focus:border-gold-500 focus:outline-none"
          >
            <option value="">Semua Kategori</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button type="submit" variant="default" size="sm">
            Terapkan
          </Button>
          {(query || statusFilter !== "all" || categoryId) && (
            <Button asChild variant="outline-navy" size="sm">
              <Link href="/admin/konten">Reset</Link>
            </Button>
          )}
        </div>
      </form>

      {data.items.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-10 text-center">
          <p className="text-sm text-slate">
            Belum ada artikel yang cocok dengan filter yang dipilih.
          </p>
          <Button asChild size="cta" className="mt-5">
            <Link href="/admin/konten/artikel/baru">Tulis Artikel Pertama</Link>
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-white">
          <ul className="divide-y divide-line">
            {data.items.map((article) => (
              <li
                key={article.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-4">
                  {article.coverImageId ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/files/${article.coverImageId}`}
                      alt=""
                      className="hidden size-16 shrink-0 rounded-md border border-line object-cover sm:block"
                    />
                  ) : (
                    <div
                      aria-hidden
                      className="hidden size-16 shrink-0 items-center justify-center rounded-md border border-line bg-ivory/70 text-[10px] text-slate sm:flex"
                    >
                      Tanpa Sampul
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-xs font-medium",
                          article.isPublished
                            ? "bg-success-soft text-success-text"
                            : "bg-ivory text-slate",
                        )}
                      >
                        {article.isPublished ? "Terbit" : "Draf"}
                      </span>
                      {article.category && (
                        <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-navy-700">
                          {article.category.name}
                        </span>
                      )}
                      <span className="font-mono text-xs text-slate">/{article.slug}</span>
                    </div>

                    <h2 className="mt-1.5 font-serif text-lg font-semibold text-navy-900">
                      <Link
                        href={`/admin/konten/artikel/${article.id}`}
                        className="hover:underline"
                      >
                        {article.title}
                      </Link>
                    </h2>

                    <p className="mt-1 line-clamp-2 text-sm text-slate">{article.excerpt}</p>
                    <p className="mt-1.5 text-xs text-slate">
                      Penulis: {article.author.name} ·{" "}
                      {article.publishedAt
                        ? `Terbit ${dateFormat.format(article.publishedAt)}`
                        : `Diperbarui ${dateFormat.format(article.updatedAt)}`}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                  <TogglePublishButton articleId={article.id} isPublished={article.isPublished} />
                  <Button asChild variant="outline-navy" size="sm">
                    <Link href={`/admin/konten/artikel/${article.id}`}>
                      <Pencil aria-hidden className="size-3.5" />
                      Sunting
                    </Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-line bg-ivory/40 px-5 py-3 text-sm">
              <span className="text-slate tabular-nums">
                Halaman {data.page} dari {data.totalPages} ({data.total} artikel)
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
