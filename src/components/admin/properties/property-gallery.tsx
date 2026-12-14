"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import {
  removePropertyImageAction,
  updatePropertyImageAction,
  uploadAndAddPropertyImageAction,
} from "@/app/(admin)/admin/properti/actions";
import {
  FieldShell,
  fieldInputClass,
  SaveButton,
  ServiceNotice,
} from "@/components/admin/services/service-fields";
import { publicImageUrl } from "@/lib/files";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { FileSizeInput } from "@/components/shared/file-size-input";
import { Button } from "@/components/ui/button";
import { UPLOAD_HARD_LIMIT_MB } from "@/lib/files";
import { PROPERTY_LIMITS } from "@/lib/validation/property";
import { idleServiceForm } from "@/lib/validation/service";

export type GalleryImageItem = {
  id: string;
  fileId: string;
  alt: string | null;
  sortOrder: number;
};

export function PropertyGalleryManager({
  propertyId,
  images,
}: {
  propertyId: string;
  images: GalleryImageItem[];
}) {
  const [uploadState, uploadAction, onUploadSubmit, uploadPending] = usePreservedActionState(
    uploadAndAddPropertyImageAction.bind(null, propertyId),
    idleServiceForm,
  );

  return (
    <section
      aria-labelledby="galeri-heading"
      className="space-y-6 rounded-lg border border-line bg-white p-6 md:p-8"
    >
      <div>
        <h2 id="galeri-heading" className="font-serif text-2xl text-navy-900">
          Galeri Foto Properti
        </h2>
        <p className="mt-1 text-sm text-slate">
          Unggah foto JPG atau PNG (maksimal {UPLOAD_HARD_LIMIT_MB} MB, maks.{" "}
          {PROPERTY_LIMITS.galleryMaxImages} foto). Gambar otomatis dikonversi ke WebP dan
          dibersihkan dari metadata EXIF.
        </p>
      </div>

      <form
        key={uploadState.savedAt ?? "upload-prop-img"}
        action={uploadAction}
        onSubmit={onUploadSubmit}
        noValidate
        className="space-y-4 rounded-lg border border-dashed border-line bg-ivory/40 p-5"
      >
        <ServiceNotice state={uploadState} />

        <div className="grid gap-4 md:grid-cols-2">
          <FieldShell
            id="gallery-file"
            label="Pilih Foto (JPG / PNG)"
            required
            error={uploadState.errors?.file}
          >
            <FileSizeInput
              id="gallery-file"
              name="file"
              accept="image/jpeg,image/png"
              required
              className="mt-1.5 block w-full text-sm text-charcoal file:mr-4 file:rounded-md file:border file:border-line file:bg-white file:px-3.5 file:py-2 file:text-xs file:font-medium file:text-navy-900 hover:file:border-gold-500"
            />
          </FieldShell>

          <FieldShell
            id="gallery-alt"
            label="Teks Alternatif / Keterangan Foto"
            hint="Membantu aksesibilitas dan pencarian (misal: Tampak depan ruko)."
            error={uploadState.errors?.alt}
          >
            <input
              id="gallery-alt"
              name="alt"
              type="text"
              maxLength={PROPERTY_LIMITS.galleryAltMax}
              defaultValue={uploadState.values?.alt ?? ""}
              className={fieldInputClass}
            />
          </FieldShell>
        </div>

        <SaveButton pending={uploadPending}>Tambahkan ke Galeri</SaveButton>
      </form>

      {images.length === 0 ? (
        <p className="text-sm text-slate">
          Belum ada foto di galeri properti ini. Tambahkan foto utama terlebih dahulu.
        </p>
      ) : (
        <div className="space-y-4">
          {images.map((img, index) => (
            <GalleryImageRow
              key={img.id}
              propertyId={propertyId}
              image={img}
              isPrimary={index === 0}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function GalleryImageRow({
  propertyId,
  image,
  isPrimary,
}: {
  propertyId: string;
  image: GalleryImageItem;
  isPrimary: boolean;
}) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    updatePropertyImageAction.bind(null, propertyId, image.id),
    idleServiceForm,
  );
  const [removing, startRemove] = useTransition();
  const [removeError, setRemoveError] = useState<string | null>(null);

  const err = state.errors ?? {};
  const v = state.values ?? {};

  return (
    <div className="rounded-lg border border-line bg-ivory/20 p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={publicImageUrl(image.fileId, "thumb")}
          loading="lazy"
          alt={image.alt ?? "Foto properti"}
          className="h-28 w-full shrink-0 rounded-md border border-line object-cover sm:w-40"
        />

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate">
            {isPrimary && (
              <span className="rounded-full bg-gold-100 px-2.5 py-0.5 font-medium text-gold-800">
                Foto Utama
              </span>
            )}
            <span className="font-mono">ID: {image.fileId}</span>
          </div>

          <ServiceNotice state={state} />
          {removeError && (
            <p role="alert" className="text-xs text-danger">
              {removeError}
            </p>
          )}

          <form
            action={action}
            onSubmit={onSubmit}
            noValidate
            className="grid gap-3 md:grid-cols-[1fr_110px_auto] md:items-end"
          >
            <FieldShell id={`img-alt-${image.id}`} label="Keterangan (Alt)" error={err.alt}>
              <input
                id={`img-alt-${image.id}`}
                name="alt"
                type="text"
                maxLength={PROPERTY_LIMITS.galleryAltMax}
                defaultValue={v.alt ?? image.alt ?? ""}
                className={fieldInputClass}
              />
            </FieldShell>

            <FieldShell id={`img-sort-${image.id}`} label="Urutan" error={err.sortOrder}>
              <input
                id={`img-sort-${image.id}`}
                name="sortOrder"
                type="number"
                min={0}
                max={PROPERTY_LIMITS.sortOrderMax}
                defaultValue={v.sortOrder ?? String(image.sortOrder)}
                className={`${fieldInputClass} tabular-nums`}
              />
            </FieldShell>

            <div className="flex items-center gap-2">
              <SaveButton pending={pending} variant="outline-navy">
                Simpan
              </SaveButton>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={removing}
                onClick={() => {
                  setRemoveError(null);
                  startRemove(async () => {
                    const res = await removePropertyImageAction(propertyId, image.id);
                    if (!res.ok) setRemoveError(res.message ?? "Gagal menghapus foto.");
                  });
                }}
              >
                <Trash2 aria-hidden className="size-3.5" />
                Hapus
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
