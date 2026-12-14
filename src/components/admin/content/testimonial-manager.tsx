"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import {
  createTestimonialAction,
  deleteTestimonialAction,
  updateTestimonialAction,
} from "@/app/(admin)/admin/konten/cms-actions";
import { PublicImagePicker } from "@/components/admin/content/public-image-picker";
import {
  FieldShell,
  fieldInputClass,
  SaveButton,
  ServiceNotice,
} from "@/components/admin/services/service-fields";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import { CONTENT_LIMITS } from "@/lib/validation/content";
import { idleServiceForm } from "@/lib/validation/service";

export type TestimonialRow = {
  id: string;
  clientName: string;
  clientRole: string | null;
  quote: string;
  rating: number | null;
  photoId: string | null;
  sortOrder: number;
  isActive: boolean;
};

export function CreateTestimonialForm() {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    createTestimonialAction,
    idleServiceForm,
  );
  const [rating, setRating] = useState("5");

  const err = state.errors ?? {};
  const v = state.values ?? {};

  return (
    <form
      key={state.savedAt ?? "create-testi"}
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-5 rounded-lg border border-line bg-white p-6"
    >
      <div>
        <h2 className="font-serif text-xl text-navy-900">Tambah Testimoni Klien</h2>
        <p className="mt-1 text-xs text-slate">
          Catat testimoni asli atas persetujuan klien. Jika kosong atau nonaktif, bagian testimoni
          di beranda tidak ditampilkan.
        </p>
      </div>

      <ServiceNotice state={state} />

      <div className="grid gap-4 md:grid-cols-3">
        <FieldShell id="new-t-name" label="Nama Klien" required error={err.clientName}>
          <input
            id="new-t-name"
            name="clientName"
            type="text"
            required
            maxLength={CONTENT_LIMITS.clientNameMax}
            defaultValue={v.clientName ?? ""}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id="new-t-role" label="Jabatan / Perusahaan (Opsional)" error={err.clientRole}>
          <input
            id="new-t-role"
            name="clientRole"
            type="text"
            maxLength={CONTENT_LIMITS.clientRoleMax}
            defaultValue={v.clientRole ?? ""}
            placeholder="Misal: Direktur PT Sinar Jaya"
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id="new-t-rating" label="Penilaian (Bintang)" error={err.rating}>
          <select
            id="new-t-rating"
            name="rating"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            className={fieldInputClass}
          >
            <option value="">Tanpa Bintang</option>
            <option value="5">5 Bintang</option>
            <option value="4">4 Bintang</option>
            <option value="3">3 Bintang</option>
            <option value="2">2 Bintang</option>
            <option value="1">1 Bintang</option>
          </select>
        </FieldShell>
      </div>

      <FieldShell id="new-t-quote" label="Kutipan Testimoni" required error={err.quote}>
        <textarea
          id="new-t-quote"
          name="quote"
          rows={3}
          required
          maxLength={CONTENT_LIMITS.quoteMax}
          defaultValue={v.quote ?? ""}
          className={fieldInputClass}
        />
      </FieldShell>

      <PublicImagePicker
        name="photoId"
        initialImageId={v.photoId ?? null}
        label="Foto Profil Klien (Opsional)"
        error={err.photoId}
      />

      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <FieldShell id="new-t-sort" label="Urutan Tampil" error={err.sortOrder}>
          <input
            id="new-t-sort"
            name="sortOrder"
            type="number"
            min={0}
            max={CONTENT_LIMITS.sortOrderMax}
            defaultValue={v.sortOrder ?? "0"}
            className={`${fieldInputClass} tabular-nums`}
          />
        </FieldShell>

        <label className="flex items-center gap-2.5 pb-2.5 text-sm">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={v.isActive ? v.isActive === "on" : true}
            className="size-4 accent-navy-900"
          />
          <span className="font-medium text-charcoal">Tampilkan di halaman publik</span>
        </label>
      </div>

      <SaveButton pending={pending}>Tambah Testimoni</SaveButton>
    </form>
  );
}

export function EditTestimonialCard({ item }: { item: TestimonialRow }) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    updateTestimonialAction.bind(null, item.id),
    idleServiceForm,
  );
  const [rating, setRating] = useState(item.rating !== null ? String(item.rating) : "");
  const [deleting, startDelete] = useTransition();
  const [delError, setDelError] = useState<string | null>(null);

  const err = state.errors ?? {};
  const v = state.values ?? {};
  const activeChecked = v.isActive !== undefined ? v.isActive === "on" : item.isActive;

  return (
    <form
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-4 rounded-lg border border-line bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-navy-900">{item.clientName}</span>
        <span className="text-xs text-slate">
          {item.isActive ? "Aktif di beranda" : "Nonaktif (tersembunyi)"}
        </span>
      </div>

      <ServiceNotice state={state} />
      {delError && (
        <p role="alert" className="text-xs text-danger">
          {delError}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <FieldShell id={`t-name-${item.id}`} label="Nama Klien" required error={err.clientName}>
          <input
            id={`t-name-${item.id}`}
            name="clientName"
            type="text"
            required
            maxLength={CONTENT_LIMITS.clientNameMax}
            defaultValue={v.clientName ?? item.clientName}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id={`t-role-${item.id}`} label="Jabatan / Perusahaan" error={err.clientRole}>
          <input
            id={`t-role-${item.id}`}
            name="clientRole"
            type="text"
            maxLength={CONTENT_LIMITS.clientRoleMax}
            defaultValue={v.clientRole ?? item.clientRole ?? ""}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id={`t-rating-${item.id}`} label="Penilaian" error={err.rating}>
          <select
            id={`t-rating-${item.id}`}
            name="rating"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            className={fieldInputClass}
          >
            <option value="">Tanpa Bintang</option>
            <option value="5">5 Bintang</option>
            <option value="4">4 Bintang</option>
            <option value="3">3 Bintang</option>
            <option value="2">2 Bintang</option>
            <option value="1">1 Bintang</option>
          </select>
        </FieldShell>
      </div>

      <FieldShell id={`t-quote-${item.id}`} label="Kutipan" required error={err.quote}>
        <textarea
          id={`t-quote-${item.id}`}
          name="quote"
          rows={3}
          required
          maxLength={CONTENT_LIMITS.quoteMax}
          defaultValue={v.quote ?? item.quote}
          className={fieldInputClass}
        />
      </FieldShell>

      <PublicImagePicker
        name="photoId"
        initialImageId={v.photoId ?? item.photoId}
        label="Foto Profil Klien (Opsional)"
        error={err.photoId}
      />

      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <FieldShell id={`t-sort-${item.id}`} label="Urutan Tampil" error={err.sortOrder}>
          <input
            id={`t-sort-${item.id}`}
            name="sortOrder"
            type="number"
            min={0}
            max={CONTENT_LIMITS.sortOrderMax}
            defaultValue={v.sortOrder ?? String(item.sortOrder)}
            className={`${fieldInputClass} tabular-nums`}
          />
        </FieldShell>

        <label className="flex items-center gap-2.5 pb-2.5 text-sm">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={activeChecked}
            className="size-4 accent-navy-900"
          />
          <span className="font-medium text-charcoal">Tampilkan di halaman publik</span>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={deleting}
          onClick={() => {
            setDelError(null);
            startDelete(async () => {
              const res = await deleteTestimonialAction(item.id);
              if (!res.ok) setDelError(res.message ?? "Gagal menghapus testimoni.");
            });
          }}
        >
          <Trash2 aria-hidden className="size-3.5" />
          Hapus Testimoni
        </Button>

        <SaveButton pending={pending} variant="outline-navy">
          Simpan Perubahan
        </SaveButton>
      </div>
    </form>
  );
}
