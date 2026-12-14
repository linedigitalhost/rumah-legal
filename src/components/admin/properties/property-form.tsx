"use client";

import Link from "next/link";
import { useState } from "react";

import { createPropertyAction, updatePropertyAction } from "@/app/(admin)/admin/properti/actions";
import {
  FieldShell,
  fieldInputClass,
  SaveButton,
  ServiceNotice,
  SlugWarning,
} from "@/components/admin/services/service-fields";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import type { PropertyListingType, PropertyStatus, PropertyType } from "@/generated/prisma/client";
import { propertyListingTypeLabels, propertyStatusLabels, propertyTypeLabels } from "@/lib/labels";
import { formatRupiah } from "@/lib/money";
import {
  PROPERTY_LIMITS,
  PROPERTY_LISTING_TYPES,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
} from "@/lib/validation/property";
import { idleServiceForm, slugify } from "@/lib/validation/service";

export type PropertyFormInitial = {
  id?: string;
  title: string;
  slug: string;
  description: string;
  listingType: PropertyListingType;
  propertyType: PropertyType;
  status: PropertyStatus;
  /** BigInt dikirim dari server sebagai string. */
  price: string;
  pricePeriod: string | null;
  city: string;
  district: string | null;
  address: string | null;
  landAreaM2: number | null;
  buildingAreaM2: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  certificate: string | null;
  latitude: number | null;
  longitude: number | null;
  isFeatured: boolean;
  isPublished: boolean;
};

export function PropertyForm({
  mode,
  initial,
  justCreated,
}: {
  mode: "create" | "edit";
  initial: PropertyFormInitial;
  justCreated?: boolean;
}) {
  const actionFn =
    mode === "create" ? createPropertyAction : updatePropertyAction.bind(null, initial.id ?? "");

  const [state, action, onSubmit, pending] = usePreservedActionState(actionFn, idleServiceForm);
  const [slugValue, setSlugValue] = useState(initial.slug);
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [listingType, setListingType] = useState<PropertyListingType>(initial.listingType);
  const [propertyType, setPropertyType] = useState<PropertyType>(initial.propertyType);
  const [status, setStatus] = useState<PropertyStatus>(initial.status);
  const [priceText, setPriceText] = useState(initial.price);

  const v = state.values ?? {};
  const err = state.errors ?? {};

  const priceDigits = priceText.replace(/[.\s,]/g, "");
  let pricePreview: string | null = null;
  if (/^\d+$/.test(priceDigits)) {
    const val = BigInt(priceDigits);
    if (val > BigInt(0) && val <= PROPERTY_LIMITS.priceMax) {
      pricePreview = formatRupiah(val);
    }
  }

  const isFeaturedChecked = v.isFeatured !== undefined ? v.isFeatured === "on" : initial.isFeatured;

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
          Listing properti tersimpan. Anda sekarang dapat mengunggah foto galeri di bawah ini.
        </div>
      )}

      <ServiceNotice state={state} />

      <div className="grid gap-6 md:grid-cols-2">
        <FieldShell id="title" label="Judul Listing" required error={err.title}>
          <input
            id="title"
            name="title"
            type="text"
            required
            maxLength={PROPERTY_LIMITS.titleMax}
            defaultValue={v.title ?? initial.title}
            onChange={(e) => {
              if (!slugEdited) setSlugValue(slugify(e.target.value));
            }}
            placeholder="Misal: Ruko 3 Lantai Strategis Kayutangi"
            aria-invalid={Boolean(err.title)}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell
          id="slug"
          label="Slug URL"
          required
          hint={mode === "create" ? "Diisi otomatis dari judul." : undefined}
          error={err.slug}
        >
          <input
            id="slug"
            name="slug"
            type="text"
            required
            maxLength={PROPERTY_LIMITS.slugMax}
            value={v.slug ?? slugValue}
            onChange={(e) => {
              setSlugEdited(true);
              setSlugValue(e.target.value.toLowerCase());
            }}
            aria-invalid={Boolean(err.slug)}
            className={`${fieldInputClass} font-mono`}
          />
          {mode === "edit" && initial.isPublished && (
            <SlugWarning publicPath={`/properti/${v.slug ?? slugValue}`} />
          )}
        </FieldShell>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <FieldShell id="listingType" label="Jenis Penawaran" required error={err.listingType}>
          <select
            id="listingType"
            name="listingType"
            value={listingType}
            onChange={(e) => setListingType(e.target.value as PropertyListingType)}
            className={fieldInputClass}
          >
            {PROPERTY_LISTING_TYPES.map((lt) => (
              <option key={lt} value={lt}>
                {propertyListingTypeLabels[lt]}
              </option>
            ))}
          </select>
        </FieldShell>

        <FieldShell id="propertyType" label="Tipe Properti" required error={err.propertyType}>
          <select
            id="propertyType"
            name="propertyType"
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value as PropertyType)}
            className={fieldInputClass}
          >
            {PROPERTY_TYPES.map((pt) => (
              <option key={pt} value={pt}>
                {propertyTypeLabels[pt]}
              </option>
            ))}
          </select>
        </FieldShell>

        <FieldShell id="status" label="Status Ketersediaan" required error={err.status}>
          <select
            id="status"
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as PropertyStatus)}
            className={fieldInputClass}
          >
            {PROPERTY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {propertyStatusLabels[st]}
              </option>
            ))}
          </select>
        </FieldShell>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <FieldShell
          id="price"
          label="Harga (Rupiah penuh)"
          required
          hint={pricePreview ? `Pratinjau: ${pricePreview}` : "Masukkan angka bulat dalam Rupiah."}
          error={err.price}
        >
          <input
            id="price"
            name="price"
            type="text"
            inputMode="numeric"
            required
            value={v.price ?? priceText}
            onChange={(e) => setPriceText(e.target.value)}
            placeholder="Misal: 1850000000"
            aria-invalid={Boolean(err.price)}
            className={`${fieldInputClass} tabular-nums`}
          />
        </FieldShell>

        {listingType === "RENT" ? (
          <FieldShell
            id="pricePeriod"
            label="Periode Sewa"
            hint="Misal: bulan atau tahun."
            error={err.pricePeriod}
          >
            <input
              id="pricePeriod"
              name="pricePeriod"
              type="text"
              maxLength={PROPERTY_LIMITS.pricePeriodMax}
              defaultValue={v.pricePeriod ?? initial.pricePeriod ?? "tahun"}
              aria-invalid={Boolean(err.pricePeriod)}
              className={fieldInputClass}
            />
          </FieldShell>
        ) : (
          <div className="rounded-lg border border-line bg-ivory/40 p-4 text-xs leading-relaxed text-slate">
            <strong className="text-navy-900">Status publikasi saat ini:</strong>{" "}
            {initial.isPublished ? "Terbit (Publik)" : "Draf (Belum Terbit)"}.
            <br />
            Penghapusan dari halaman publik dilakukan dengan mengembalikan ke draf (ADR 0005).
          </div>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <FieldShell id="city" label="Kota / Kabupaten" required error={err.city}>
          <input
            id="city"
            name="city"
            type="text"
            required
            maxLength={PROPERTY_LIMITS.cityMax}
            defaultValue={v.city ?? initial.city}
            placeholder="Misal: Banjarmasin"
            aria-invalid={Boolean(err.city)}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id="district" label="Kecamatan (Opsional)" error={err.district}>
          <input
            id="district"
            name="district"
            type="text"
            maxLength={PROPERTY_LIMITS.districtMax}
            defaultValue={v.district ?? initial.district ?? ""}
            placeholder="Misal: Banjarmasin Utara"
            aria-invalid={Boolean(err.district)}
            className={fieldInputClass}
          />
        </FieldShell>
      </div>

      <FieldShell
        id="description"
        label="Deskripsi Properti (Markdown)"
        required
        hint="Gunakan paragraf dan daftar poin untuk menjelaskan akses, fasilitas, dan keunggulan properti."
        error={err.description}
      >
        <textarea
          id="description"
          name="description"
          rows={6}
          required
          maxLength={PROPERTY_LIMITS.descriptionMax}
          defaultValue={v.description ?? initial.description}
          aria-invalid={Boolean(err.description)}
          className={fieldInputClass}
        />
      </FieldShell>

      <fieldset className="space-y-4 rounded-lg border border-line bg-ivory/40 p-5">
        <legend className="px-1 text-sm font-semibold text-navy-900">
          Spesifikasi & Legalitas
        </legend>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <FieldShell id="landAreaM2" label="Luas Tanah (m²)" error={err.landAreaM2}>
            <input
              id="landAreaM2"
              name="landAreaM2"
              type="text"
              inputMode="numeric"
              defaultValue={
                v.landAreaM2 ?? (initial.landAreaM2 !== null ? String(initial.landAreaM2) : "")
              }
              className={fieldInputClass}
            />
          </FieldShell>
          <FieldShell id="buildingAreaM2" label="Luas Bangunan (m²)" error={err.buildingAreaM2}>
            <input
              id="buildingAreaM2"
              name="buildingAreaM2"
              type="text"
              inputMode="numeric"
              defaultValue={
                v.buildingAreaM2 ??
                (initial.buildingAreaM2 !== null ? String(initial.buildingAreaM2) : "")
              }
              className={fieldInputClass}
            />
          </FieldShell>
          <FieldShell id="bedrooms" label="Kamar Tidur" error={err.bedrooms}>
            <input
              id="bedrooms"
              name="bedrooms"
              type="text"
              inputMode="numeric"
              defaultValue={
                v.bedrooms ?? (initial.bedrooms !== null ? String(initial.bedrooms) : "")
              }
              className={fieldInputClass}
            />
          </FieldShell>
          <FieldShell id="bathrooms" label="Kamar Mandi" error={err.bathrooms}>
            <input
              id="bathrooms"
              name="bathrooms"
              type="text"
              inputMode="numeric"
              defaultValue={
                v.bathrooms ?? (initial.bathrooms !== null ? String(initial.bathrooms) : "")
              }
              className={fieldInputClass}
            />
          </FieldShell>
          <FieldShell id="certificate" label="Sertifikat" error={err.certificate}>
            <input
              id="certificate"
              name="certificate"
              type="text"
              maxLength={PROPERTY_LIMITS.certificateMax}
              placeholder="SHM / HGB / SHMRS"
              defaultValue={v.certificate ?? initial.certificate ?? ""}
              className={fieldInputClass}
            />
          </FieldShell>
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-lg border border-line bg-ivory/40 p-5">
        <legend className="px-1 text-sm font-semibold text-navy-900">
          Catatan Lokasi Internal (Privasi)
        </legend>
        <p className="text-xs leading-relaxed text-slate">
          Alamat lengkap dan koordinat tepat hanya disimpan untuk keperluan internal admin dan{" "}
          <strong>tidak ditampilkan</strong> di halaman publik (halaman publik hanya menampilkan
          kota dan kecamatan).
        </p>

        <FieldShell id="address" label="Alamat Lengkap (Internal)" error={err.address}>
          <input
            id="address"
            name="address"
            type="text"
            maxLength={PROPERTY_LIMITS.addressMax}
            defaultValue={v.address ?? initial.address ?? ""}
            className={fieldInputClass}
          />
        </FieldShell>

        <div className="grid gap-4 sm:grid-cols-2">
          <FieldShell id="latitude" label="Latitude (Opsional)" error={err.latitude}>
            <input
              id="latitude"
              name="latitude"
              type="text"
              placeholder="-3.31987"
              defaultValue={
                v.latitude ?? (initial.latitude !== null ? String(initial.latitude) : "")
              }
              className={`${fieldInputClass} font-mono`}
            />
          </FieldShell>
          <FieldShell id="longitude" label="Longitude (Opsional)" error={err.longitude}>
            <input
              id="longitude"
              name="longitude"
              type="text"
              placeholder="114.59075"
              defaultValue={
                v.longitude ?? (initial.longitude !== null ? String(initial.longitude) : "")
              }
              className={`${fieldInputClass} font-mono`}
            />
          </FieldShell>
        </div>
      </fieldset>

      <label className="flex items-center gap-3 rounded-lg border border-line bg-white p-4 text-sm">
        <input
          type="checkbox"
          name="isFeatured"
          defaultChecked={isFeaturedChecked}
          className="size-4 rounded border-line accent-navy-900"
        />
        <span>
          <strong className="text-navy-900">Tandai sebagai Properti Unggulan</strong>
          <span className="block text-xs text-slate">
            Listing unggulan diprioritaskan di urutan atas daftar.
          </span>
        </span>
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <Button asChild variant="outline-navy">
          <Link href="/admin/properti">Kembali ke Daftar Properti</Link>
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
                Tarik ke Draf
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
