"use client";

import Link from "next/link";
import { useState } from "react";

import { createArticleAction, updateArticleAction } from "@/app/(admin)/admin/konten/actions";
import { PublicImagePicker } from "@/components/admin/content/public-image-picker";
import { TiptapEditor } from "@/components/admin/content/tiptap-editor";
import {
  FieldShell,
  fieldInputClass,
  SaveButton,
  ServiceNotice,
  SlugWarning,
} from "@/components/admin/services/service-fields";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import { EMPTY_TIPTAP_DOC, parseTiptapDoc, type TiptapDoc } from "@/lib/article-content";
import { ARTICLE_LIMITS } from "@/lib/validation/article";
import { idleServiceForm, slugify } from "@/lib/validation/service";

export type ArticleCategoryOption = {
  id: string;
  name: string;
  slug: string;
};

export type ArticleFormInitial = {
  id?: string;
  title: string;
  slug: string;
  categoryId: string | null;
  excerpt: string;
  coverImageId: string | null;
  contentJson: TiptapDoc;
  contentHtml?: string;
  seoTitle: string | null;
  seoDescription: string | null;
  isPublished: boolean;
};

export function ArticleForm({
  mode,
  categories,
  initial,
  justCreated,
}: {
  mode: "create" | "edit";
  categories: ArticleCategoryOption[];
  initial: ArticleFormInitial;
  justCreated?: boolean;
}) {
  const actionFn =
    mode === "create" ? createArticleAction : updateArticleAction.bind(null, initial.id ?? "");

  const [state, action, onSubmit, pending] = usePreservedActionState(actionFn, idleServiceForm);
  const [slugValue, setSlugValue] = useState(initial.slug);
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [categoryId, setCategoryId] = useState(initial.categoryId ?? "");

  const v = state.values ?? {};
  const err = state.errors ?? {};

  const initialDoc =
    (v.contentJson ? parseTiptapDoc(v.contentJson) : null) ??
    initial.contentJson ??
    EMPTY_TIPTAP_DOC;

  return (
    <form
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-6 rounded-lg border border-line bg-white p-6 md:p-8"
    >
      {justCreated && state.status === "idle" && (
        <div
          role="status"
          className="rounded-md border border-success/30 bg-success-soft p-4 text-sm text-success-text"
        >
          Artikel baru tersimpan. Anda dapat melanjutkan penyuntingan atau menerbitkannya kapan
          saja.
        </div>
      )}

      <ServiceNotice state={state} />

      <div className="grid gap-6 md:grid-cols-2">
        <FieldShell id="title" label="Judul Artikel" required error={err.title}>
          <input
            id="title"
            name="title"
            type="text"
            required
            maxLength={ARTICLE_LIMITS.titleMax}
            defaultValue={v.title ?? initial.title}
            onChange={(e) => {
              if (!slugEdited) setSlugValue(slugify(e.target.value));
            }}
            aria-invalid={Boolean(err.title)}
            placeholder="Misal: Panduan Lengkap Pendirian PT untuk UMKM"
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell
          id="slug"
          label="Slug URL"
          required
          hint={
            mode === "create"
              ? "Diisi otomatis dari judul; dapat disesuaikan sebelum terbit."
              : undefined
          }
          error={err.slug}
        >
          <input
            id="slug"
            name="slug"
            type="text"
            required
            maxLength={ARTICLE_LIMITS.slugMax}
            value={v.slug ?? slugValue}
            onChange={(e) => {
              setSlugEdited(true);
              setSlugValue(e.target.value.toLowerCase());
            }}
            aria-invalid={Boolean(err.slug)}
            className={`${fieldInputClass} font-mono`}
          />
          {mode === "edit" && initial.isPublished && (
            <SlugWarning publicPath={`/artikel/${v.slug ?? slugValue}`} />
          )}
        </FieldShell>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <FieldShell id="categoryId" label="Kategori Artikel" error={err.categoryId}>
          <select
            id="categoryId"
            name="categoryId"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            aria-invalid={Boolean(err.categoryId)}
            className={fieldInputClass}
          >
            <option value="">Tanpa Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </FieldShell>

        <div className="rounded-lg border border-line bg-ivory/40 p-4 text-sm">
          <p className="font-medium text-navy-900">
            Status saat ini: {initial.isPublished ? "Terbit (Publik)" : "Draf (Belum Terbit)"}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate">
            Artikel berstatus draf hanya terlihat di dashboard admin dan tidak tampil untuk
            pengunjung.
          </p>
        </div>
      </div>

      <FieldShell
        id="excerpt"
        label="Ringkasan Artikel"
        required
        hint={`Maksimal ${ARTICLE_LIMITS.excerptMax} karakter. Tampil pada kartu daftar artikel.`}
        error={err.excerpt}
      >
        <textarea
          id="excerpt"
          name="excerpt"
          rows={3}
          required
          maxLength={ARTICLE_LIMITS.excerptMax}
          defaultValue={v.excerpt ?? initial.excerpt}
          aria-invalid={Boolean(err.excerpt)}
          className={fieldInputClass}
        />
      </FieldShell>

      <PublicImagePicker
        name="coverImageId"
        initialImageId={v.coverImageId ?? initial.coverImageId}
        label="Gambar Sampul (Opsional)"
        error={err.coverImageId}
      />

      <div className="space-y-1.5">
        <span className="block text-sm font-medium text-charcoal">
          Isi Artikel <span className="text-danger">*</span>
        </span>
        <TiptapEditor name="contentJson" initialDoc={initialDoc} error={err.contentJson} />
      </div>

      <fieldset className="space-y-4 rounded-lg border border-line bg-ivory/40 p-5">
        <legend className="px-1 text-sm font-semibold text-navy-900">
          Metadata SEO (Opsional)
        </legend>
        <div className="grid gap-4 md:grid-cols-2">
          <FieldShell
            id="seoTitle"
            label="Judul SEO"
            hint={`Maksimal ${ARTICLE_LIMITS.seoTitleMax} karakter. Kosongkan untuk memakai judul artikel.`}
            error={err.seoTitle}
          >
            <input
              id="seoTitle"
              name="seoTitle"
              type="text"
              maxLength={ARTICLE_LIMITS.seoTitleMax}
              defaultValue={v.seoTitle ?? initial.seoTitle ?? ""}
              aria-invalid={Boolean(err.seoTitle)}
              className={fieldInputClass}
            />
          </FieldShell>
          <FieldShell
            id="seoDescription"
            label="Deskripsi SEO"
            hint={`Maksimal ${ARTICLE_LIMITS.seoDescriptionMax} karakter. Kosongkan untuk memakai ringkasan.`}
            error={err.seoDescription}
          >
            <input
              id="seoDescription"
              name="seoDescription"
              type="text"
              maxLength={ARTICLE_LIMITS.seoDescriptionMax}
              defaultValue={v.seoDescription ?? initial.seoDescription ?? ""}
              aria-invalid={Boolean(err.seoDescription)}
              className={fieldInputClass}
            />
          </FieldShell>
        </div>
      </fieldset>

      {mode === "edit" && initial.contentHtml && (
        <details className="rounded-lg border border-line bg-white p-5">
          <summary className="cursor-pointer text-sm font-medium text-navy-900">
            Pratinjau HTML Tersanitasi (Hasil Render Server)
          </summary>
          <div
            className="mt-4 border-t border-line pt-4 text-[15px] leading-relaxed text-charcoal [&_a]:text-navy-700 [&_a]:underline [&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:border-gold-500 [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:text-navy-900 [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:font-serif [&_h3]:text-xl [&_h3]:text-navy-900 [&_img]:my-4 [&_img]:max-h-80 [&_img]:rounded-md [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6"
            dangerouslySetInnerHTML={{ __html: initial.contentHtml }}
          />
        </details>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <Button asChild variant="outline-navy">
          <Link href="/admin/konten">Kembali ke Daftar Artikel</Link>
        </Button>

        <div className="flex flex-wrap items-center gap-3">
          {mode === "create" ? (
            <>
              <Button
                type="submit"
                name="intent"
                value="draft"
                variant="outline-navy"
                disabled={pending}
              >
                Simpan sebagai Draf
              </Button>
              <Button type="submit" name="intent" value="publish" size="cta" disabled={pending}>
                Simpan & Terbitkan
              </Button>
            </>
          ) : initial.isPublished ? (
            <>
              <Button
                type="submit"
                name="intent"
                value="draft"
                variant="outline-navy"
                disabled={pending}
              >
                Kembalikan ke Draf
              </Button>
              <SaveButton pending={pending}>Simpan Perubahan</SaveButton>
            </>
          ) : (
            <>
              <Button
                type="submit"
                name="intent"
                value="keep"
                variant="outline-navy"
                disabled={pending}
              >
                Simpan Draf
              </Button>
              <Button type="submit" name="intent" value="publish" size="cta" disabled={pending}>
                Simpan & Terbitkan
              </Button>
            </>
          )}
        </div>
      </div>
    </form>
  );
}
