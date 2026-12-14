"use client";

import Link from "next/link";
import { useState } from "react";

import { createPackageAction, updatePackageAction } from "@/app/(admin)/admin/layanan/actions";
import {
  FieldShell,
  fieldInputClass,
  SaveButton,
  ServiceNotice,
  SlugWarning,
} from "@/components/admin/services/service-fields";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import { packagePriceLabel } from "@/lib/money";
import { idleServiceForm, SERVICE_LIMITS, slugify } from "@/lib/validation/service";

export type CategoryOption = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
};

export type PackageFormInitial = {
  id?: string;
  categoryId: string;
  name: string;
  slug: string;
  summary: string;
  description: string | null;
  priceFrom: number;
  priceNote: string | null;
  estimatedDays: string | null;
  sortOrder: number;
  isFeatured: boolean;
  isActive: boolean;
  categorySlug?: string;
};

export function PackageForm({
  mode,
  categories,
  initial,
  justCreated,
}: {
  mode: "create" | "edit";
  categories: CategoryOption[];
  initial: PackageFormInitial;
  justCreated?: boolean;
}) {
  const actionFn =
    mode === "create" ? createPackageAction : updatePackageAction.bind(null, initial.id ?? "");

  const [state, action, onSubmit, pending] = usePreservedActionState(actionFn, idleServiceForm);
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [slugValue, setSlugValue] = useState(initial.slug);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(mode === "edit");
  const [priceText, setPriceText] = useState(String(initial.priceFrom));

  const v = state.values ?? {};
  const err = state.errors ?? {};

  const parsedPrice = /^\d+$/.test(priceText.trim()) ? Number.parseInt(priceText.trim(), 10) : null;
  const pricePreview =
    parsedPrice !== null && parsedPrice <= SERVICE_LIMITS.priceMax
      ? packagePriceLabel(parsedPrice)
      : null;

  const isFeaturedChecked = v.isFeatured !== undefined ? v.isFeatured === "on" : initial.isFeatured;
  const isActiveChecked = v.isActive !== undefined ? v.isActive === "on" : initial.isActive;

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
          Paket layanan baru berhasil dibuat dan tampil di katalog (bila status aktif). Anda dapat
          menambahkan syarat dokumen di bawah ini.
        </div>
      )}

      <ServiceNotice state={state} />

      <div className="grid gap-6 md:grid-cols-2">
        <FieldShell id="pkg-categoryId" label="Kategori layanan" required error={err.categoryId}>
          <select
            id="pkg-categoryId"
            name="categoryId"
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            aria-invalid={err.categoryId ? true : undefined}
            aria-describedby={err.categoryId ? "pkg-categoryId-error" : undefined}
            className={fieldInputClass}
          >
            <option value="">Pilih kategori…</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
                {!cat.isActive ? " (Nonaktif)" : ""}
              </option>
            ))}
          </select>
        </FieldShell>

        <FieldShell
          id="pkg-sortOrder"
          label="Urutan tampil"
          required
          hint="Angka lebih kecil tampil lebih awal."
          error={err.sortOrder}
        >
          <input
            id="pkg-sortOrder"
            name="sortOrder"
            type="number"
            min={0}
            max={SERVICE_LIMITS.sortOrderMax}
            step={1}
            required
            defaultValue={v.sortOrder ?? String(initial.sortOrder)}
            aria-invalid={err.sortOrder ? true : undefined}
            aria-describedby={err.sortOrder ? "pkg-sortOrder-error" : undefined}
            className={`${fieldInputClass} tabular-nums`}
          />
        </FieldShell>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <FieldShell id="pkg-name" label="Nama paket" required error={err.name}>
          <input
            id="pkg-name"
            name="name"
            type="text"
            required
            maxLength={SERVICE_LIMITS.nameMax}
            defaultValue={v.name ?? initial.name}
            onChange={(e) => {
              if (mode === "create" && !slugManuallyEdited) {
                setSlugValue(slugify(e.target.value));
              }
            }}
            aria-invalid={err.name ? true : undefined}
            aria-describedby={err.name ? "pkg-name-error" : undefined}
            className={fieldInputClass}
          />
        </FieldShell>

        <div>
          <FieldShell
            id="pkg-slug"
            label="Slug URL"
            required
            hint="Huruf kecil, angka, dan tanda hubung (-)."
            error={err.slug}
          >
            {mode === "create" ? (
              <input
                id="pkg-slug"
                name="slug"
                type="text"
                required
                maxLength={SERVICE_LIMITS.slugMax}
                value={v.slug ?? slugValue}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setSlugValue(e.target.value);
                }}
                aria-invalid={err.slug ? true : undefined}
                aria-describedby={err.slug ? "pkg-slug-error" : undefined}
                className={`${fieldInputClass} font-mono`}
              />
            ) : (
              <input
                id="pkg-slug"
                name="slug"
                type="text"
                required
                maxLength={SERVICE_LIMITS.slugMax}
                defaultValue={v.slug ?? initial.slug}
                aria-invalid={err.slug ? true : undefined}
                aria-describedby={err.slug ? "pkg-slug-error" : undefined}
                className={`${fieldInputClass} font-mono`}
              />
            )}
          </FieldShell>
        </div>
      </div>

      {mode === "edit" && (
        <SlugWarning
          publicPath={`/layanan/${initial.categorySlug ?? "<kategori>"}/${initial.slug}`}
        />
      )}

      <FieldShell
        id="pkg-summary"
        label="Ringkasan"
        required
        hint="Ditampilkan pada kartu paket dan bagian atas halaman detail paket."
        error={err.summary}
      >
        <textarea
          id="pkg-summary"
          name="summary"
          rows={2}
          required
          maxLength={SERVICE_LIMITS.summaryMax}
          defaultValue={v.summary ?? initial.summary}
          aria-invalid={err.summary ? true : undefined}
          aria-describedby={err.summary ? "pkg-summary-error" : undefined}
          className={fieldInputClass}
        />
      </FieldShell>

      <FieldShell
        id="pkg-description"
        label="Deskripsi lengkap"
        hint="Opsional. Pisahkan paragraf dengan satu baris kosong."
        error={err.description}
      >
        <textarea
          id="pkg-description"
          name="description"
          rows={5}
          maxLength={SERVICE_LIMITS.descriptionMax}
          defaultValue={v.description ?? initial.description ?? ""}
          aria-invalid={err.description ? true : undefined}
          aria-describedby={err.description ? "pkg-description-error" : undefined}
          className={fieldInputClass}
        />
      </FieldShell>

      <div className="grid gap-6 md:grid-cols-3">
        <div>
          <FieldShell
            id="pkg-priceFrom"
            label="Harga mulai (rupiah)"
            required
            hint="Angka bulat tanpa titik/koma. Isi 0 untuk menampilkan 'Hubungi kami'."
            error={err.priceFrom}
          >
            <input
              id="pkg-priceFrom"
              name="priceFrom"
              type="number"
              min={0}
              max={SERVICE_LIMITS.priceMax}
              step={1}
              required
              defaultValue={v.priceFrom ?? String(initial.priceFrom)}
              onChange={(e) => setPriceText(e.target.value)}
              aria-invalid={err.priceFrom ? true : undefined}
              aria-describedby={err.priceFrom ? "pkg-priceFrom-error" : undefined}
              className={`${fieldInputClass} tabular-nums`}
            />
          </FieldShell>
          {pricePreview && (
            <p className="mt-1.5 text-xs font-medium text-navy-700 tabular-nums">
              Tampilan publik:{" "}
              {pricePreview.prefix
                ? `${pricePreview.prefix} ${pricePreview.value}`
                : pricePreview.value}
            </p>
          )}
        </div>

        <FieldShell
          id="pkg-priceNote"
          label="Catatan harga"
          hint="Contoh: Belum termasuk PNBP dan biaya notaris."
          error={err.priceNote}
        >
          <input
            id="pkg-priceNote"
            name="priceNote"
            type="text"
            maxLength={SERVICE_LIMITS.priceNoteMax}
            defaultValue={v.priceNote ?? initial.priceNote ?? ""}
            aria-invalid={err.priceNote ? true : undefined}
            aria-describedby={err.priceNote ? "pkg-priceNote-error" : undefined}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell
          id="pkg-estimatedDays"
          label="Perkiraan waktu"
          hint="Contoh: 7–14 hari kerja (gunakan tanda hubung –)."
          error={err.estimatedDays}
        >
          <input
            id="pkg-estimatedDays"
            name="estimatedDays"
            type="text"
            maxLength={SERVICE_LIMITS.estimatedDaysMax}
            defaultValue={v.estimatedDays ?? initial.estimatedDays ?? ""}
            aria-invalid={err.estimatedDays ? true : undefined}
            aria-describedby={err.estimatedDays ? "pkg-estimatedDays-error" : undefined}
            className={fieldInputClass}
          />
        </FieldShell>
      </div>

      <div className="grid gap-4 rounded-md border border-line bg-ivory/60 p-4 md:grid-cols-2">
        <label className="flex items-start gap-3 text-sm text-charcoal">
          <input
            type="checkbox"
            name="isFeatured"
            defaultChecked={isFeaturedChecked}
            className="mt-0.5 size-4 shrink-0 accent-navy-900"
          />
          <span>
            <span className="block font-medium text-navy-900">Paket unggulan (Populer)</span>
            <span className="mt-0.5 block text-xs text-slate">
              Ditampilkan di bagian Layanan Populer pada halaman beranda.
            </span>
          </span>
        </label>

        <label className="flex items-start gap-3 text-sm text-charcoal">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={isActiveChecked}
            className="mt-0.5 size-4 shrink-0 accent-navy-900"
          />
          <span>
            <span className="block font-medium text-navy-900">Paket aktif</span>
            <span className="mt-0.5 block text-xs text-slate">
              Hanya paket aktif (dalam kategori aktif) yang tampil di website publik dan form
              kontak.
            </span>
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <SaveButton pending={pending}>
          {mode === "create" ? "Tambah Paket" : "Simpan Perubahan"}
        </SaveButton>
        <Button asChild variant="outline-navy" size="cta">
          <Link href="/admin/layanan">Kembali ke Layanan</Link>
        </Button>
      </div>
    </form>
  );
}
