"use client";

import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { type ChangeEvent, useRef, useState, useTransition } from "react";

import { uploadPublicImageAction } from "@/app/(admin)/admin/konten/actions";
import { FileSizeInput } from "@/components/shared/file-size-input";
import { Button } from "@/components/ui/button";
import { UPLOAD_HARD_LIMIT_MB } from "@/lib/files";

export function PublicImagePicker({
  name,
  initialImageId,
  label = "Gambar Sampul",
  hint,
  error,
}: {
  name: string;
  initialImageId: string | null;
  label?: string;
  hint?: string;
  error?: string;
}) {
  const [imageId, setImageId] = useState<string>(initialImageId ?? "");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement | null>(null);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    const payload = new FormData();
    payload.set("file", file);

    startTransition(async () => {
      const result = await uploadPublicImageAction(payload);
      if (inputRef.current) inputRef.current.value = "";
      if (!result.ok) {
        setUploadError(result.error);
        return;
      }
      setImageId(result.id);
    });
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={imageId} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="block text-sm font-medium text-charcoal">{label}</span>
        {imageId && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setImageId("");
              setUploadError(null);
            }}
            className="h-8 text-xs text-danger hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 aria-hidden className="size-3.5" />
            Hapus Gambar
          </Button>
        )}
      </div>

      {imageId ? (
        <div className="overflow-hidden rounded-lg border border-line bg-ivory/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/files/${imageId}`}
            alt="Pratinjau gambar"
            className="max-h-64 w-full object-cover"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-white px-4 py-2.5 text-xs text-slate">
            <span>Gambar tersimpan. Perubahan berlaku setelah formulir disimpan.</span>
            <label className="cursor-pointer font-medium text-navy-700 hover:underline">
              Ganti Gambar
              <FileSizeInput
                ref={inputRef}
                accept="image/jpeg,image/png"
                onChange={handleFileChange}
                disabled={pending}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      ) : (
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-line bg-ivory/40 px-4 py-8 text-center transition-colors hover:border-gold-500 hover:bg-ivory/70">
          {pending ? (
            <Loader2 aria-hidden className="size-7 animate-spin text-navy-700" />
          ) : (
            <ImagePlus aria-hidden className="size-7 text-gold-700" />
          )}
          <span className="mt-2 text-sm font-medium text-navy-900">
            {pending ? "Memproses & mengonversi ke WebP…" : "Unggah Gambar JPG atau PNG"}
          </span>
          <span className="mt-1 text-xs text-slate">
            Maksimal {UPLOAD_HARD_LIMIT_MB} MB · Otomatis dikonversi ke WebP dan metadata EXIF
            dihapus.
          </span>
          <FileSizeInput
            ref={inputRef}
            accept="image/jpeg,image/png"
            onChange={handleFileChange}
            disabled={pending}
            className="sr-only"
          />
        </label>
      )}

      {hint && !uploadError && !error && <p className="text-xs text-slate">{hint}</p>}
      {(uploadError || error) && (
        <p role="alert" className="text-xs text-danger">
          {uploadError ?? error}
        </p>
      )}
    </div>
  );
}
