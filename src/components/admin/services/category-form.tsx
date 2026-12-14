"use client";

import Link from "next/link";
import { useState } from "react";

import { updateCategoryAction } from "@/app/(admin)/admin/layanan/actions";
import {
  FieldShell,
  fieldInputClass,
  SaveButton,
  ServiceNotice,
  SlugWarning,
} from "@/components/admin/services/service-fields";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import {
  CATEGORY_ICONS,
  categoryIconLabels,
  idleServiceForm,
  SERVICE_LIMITS,
} from "@/lib/validation/service";

export type CategoryFormInitial = {
  id: string;
  name: string;
  slug: string;
  kbli: string | null;
  summary: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  isActive: boolean;
};

export function CategoryForm({ category }: { category: CategoryFormInitial }) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    updateCategoryAction.bind(null, category.id),
    idleServiceForm,
  );

  const v = state.values ?? {};
  const err = state.errors ?? {};
  const activeChecked = v.isActive !== undefined ? v.isActive === "on" : category.isActive;
  const selectedIcon =
    v.icon ??
    (CATEGORY_ICONS.includes(category.icon as (typeof CATEGORY_ICONS)[number])
      ? category.icon!
      : "scale");
  const [iconValue, setIconValue] = useState(selectedIcon);

  return (
    <form
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-6 rounded-lg border border-line bg-white p-6 md:p-8"
    >
      <ServiceNotice state={state} />

      <div className="grid gap-6 md:grid-cols-2">
        <FieldShell id="cat-name" label="Nama kategori" required error={err.name}>
          <input
            id="cat-name"
            name="name"
            type="text"
            required
            maxLength={SERVICE_LIMITS.nameMax}
            defaultValue={v.name ?? category.name}
            aria-invalid={err.name ? true : undefined}
            aria-describedby={err.name ? "cat-name-error" : undefined}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell
          id="cat-kbli"
          label="Kode KBLI"
          hint="Opsional, sesuai akta pendirian (contoh: 69102)."
          error={err.kbli}
        >
          <input
            id="cat-kbli"
            name="kbli"
            type="text"
            maxLength={SERVICE_LIMITS.kbliMax}
            defaultValue={v.kbli ?? category.kbli ?? ""}
            aria-invalid={err.kbli ? true : undefined}
            aria-describedby={err.kbli ? "cat-kbli-error" : undefined}
            className={fieldInputClass}
          />
        </FieldShell>
      </div>

      <div>
        <FieldShell
          id="cat-slug"
          label="Slug URL"
          required
          hint="Huruf kecil, angka, dan tanda hubung (-)."
          error={err.slug}
        >
          <input
            id="cat-slug"
            name="slug"
            type="text"
            required
            maxLength={SERVICE_LIMITS.slugMax}
            defaultValue={v.slug ?? category.slug}
            aria-invalid={err.slug ? true : undefined}
            aria-describedby={err.slug ? "cat-slug-error" : undefined}
            className={`${fieldInputClass} font-mono`}
          />
        </FieldShell>
        <SlugWarning publicPath={`/layanan/${category.slug}`} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <FieldShell id="cat-icon" label="Ikon kategori" required error={err.icon}>
          <select
            id="cat-icon"
            name="icon"
            value={iconValue}
            onChange={(e) => setIconValue(e.target.value)}
            aria-invalid={err.icon ? true : undefined}
            aria-describedby={err.icon ? "cat-icon-error" : undefined}
            className={fieldInputClass}
          >
            {CATEGORY_ICONS.map((icon) => (
              <option key={icon} value={icon}>
                {categoryIconLabels[icon]}
              </option>
            ))}
          </select>
        </FieldShell>

        <FieldShell
          id="cat-sortOrder"
          label="Urutan tampil"
          required
          hint="Angka lebih kecil tampil lebih awal."
          error={err.sortOrder}
        >
          <input
            id="cat-sortOrder"
            name="sortOrder"
            type="number"
            min={0}
            max={SERVICE_LIMITS.sortOrderMax}
            step={1}
            required
            defaultValue={v.sortOrder ?? String(category.sortOrder)}
            aria-invalid={err.sortOrder ? true : undefined}
            aria-describedby={err.sortOrder ? "cat-sortOrder-error" : undefined}
            className={`${fieldInputClass} tabular-nums`}
          />
        </FieldShell>
      </div>

      <FieldShell
        id="cat-summary"
        label="Ringkasan"
        required
        hint="Ditampilkan pada kartu kategori dan deskripsi singkat halaman."
        error={err.summary}
      >
        <textarea
          id="cat-summary"
          name="summary"
          rows={3}
          required
          maxLength={SERVICE_LIMITS.summaryMax}
          defaultValue={v.summary ?? category.summary}
          aria-invalid={err.summary ? true : undefined}
          aria-describedby={err.summary ? "cat-summary-error" : undefined}
          className={fieldInputClass}
        />
      </FieldShell>

      <FieldShell
        id="cat-description"
        label="Deskripsi lengkap"
        hint="Opsional. Pisahkan paragraf dengan satu baris kosong."
        error={err.description}
      >
        <textarea
          id="cat-description"
          name="description"
          rows={5}
          maxLength={SERVICE_LIMITS.descriptionMax}
          defaultValue={v.description ?? category.description ?? ""}
          aria-invalid={err.description ? true : undefined}
          aria-describedby={err.description ? "cat-description-error" : undefined}
          className={fieldInputClass}
        />
      </FieldShell>

      <div className="rounded-md border border-line bg-ivory/60 p-4">
        <label className="flex items-start gap-3 text-sm text-charcoal">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={activeChecked}
            className="mt-0.5 size-4 shrink-0 accent-navy-900"
          />
          <span>
            <span className="block font-medium text-navy-900">Kategori aktif</span>
            <span className="mt-0.5 block text-xs text-slate">
              Bila dinonaktifkan, kategori ini beserta seluruh paket di dalamnya tidak tampil di
              website publik.
            </span>
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <SaveButton pending={pending}>Simpan Perubahan</SaveButton>
        <Button asChild variant="outline-navy" size="cta">
          <Link href="/admin/layanan">Kembali ke Layanan</Link>
        </Button>
      </div>
    </form>
  );
}
