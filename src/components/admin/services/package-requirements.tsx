"use client";

import { useActionState, useState } from "react";
import { ChevronDown, ChevronUp, FileCheck2, Loader2, Plus, Trash2 } from "lucide-react";

import {
  createRequirementAction,
  deleteRequirementAction,
  updateRequirementAction,
} from "@/app/(admin)/admin/layanan/actions";
import {
  FieldShell,
  fieldInputClass,
  SaveButton,
  ServiceNotice,
} from "@/components/admin/services/service-fields";
import { Button } from "@/components/ui/button";
import {
  DOCUMENT_MIME_OPTIONS,
  documentMimeShortLabels,
  idleServiceForm,
  SERVICE_LIMITS,
} from "@/lib/validation/service";

export type RequirementItemData = {
  id: string;
  label: string;
  description: string | null;
  isRequired: boolean;
  acceptedMime: string[];
  maxFiles: number;
  sortOrder: number;
  documentsCount: number;
};

export function PackageRequirementsSection({
  packageId,
  requirements,
}: {
  packageId: string;
  requirements: RequirementItemData[];
}) {
  const nextSortOrder =
    requirements.length === 0 ? 0 : Math.max(...requirements.map((r) => r.sortOrder)) + 1;

  return (
    <section
      aria-labelledby="syarat-dokumen-heading"
      className="space-y-6 rounded-lg border border-line bg-white p-6 md:p-8"
    >
      <div>
        <h2 id="syarat-dokumen-heading" className="text-2xl text-navy-900">
          Syarat Dokumen Persyaratan
        </h2>
        <p className="mt-1 text-sm text-slate">
          Daftar dokumen yang tampil di halaman publik paket ini dan menjadi daftar unggahan saat
          klien membuat order.
        </p>
      </div>

      {requirements.length === 0 ? (
        <p className="rounded-md border border-dashed border-line bg-ivory/50 px-4 py-6 text-center text-sm text-slate">
          Belum ada syarat dokumen untuk paket ini. Tambahkan syarat di bawah bila diperlukan.
        </p>
      ) : (
        <ul className="space-y-4">
          {requirements.map((req) => (
            <RequirementRow key={req.id} req={req} />
          ))}
        </ul>
      )}

      <AddRequirementForm packageId={packageId} nextSortOrder={nextSortOrder} />
    </section>
  );
}

function RequirementRow({ req }: { req: RequirementItemData }) {
  const [expanded, setExpanded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editState, editAction, editPending] = useActionState(
    updateRequirementAction.bind(null, req.id),
    idleServiceForm,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteRequirementAction.bind(null, req.id),
    idleServiceForm,
  );

  const v = editState.values ?? {};
  const err = editState.errors ?? {};
  const selectedMimes =
    v.acceptedMime !== undefined ? v.acceptedMime.split(",").filter(Boolean) : req.acceptedMime;
  const requiredChecked = v.isRequired !== undefined ? v.isRequired === "on" : req.isRequired;

  return (
    <li className="rounded-lg border border-line bg-ivory/40 p-4 md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <FileCheck2 aria-hidden className="size-4 shrink-0 text-gold-700" />
            <span className="font-medium text-navy-900">{req.label}</span>
            <span
              className={
                req.isRequired
                  ? "rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-medium text-navy-700"
                  : "rounded-full bg-sand px-2.5 py-0.5 text-xs text-slate"
              }
            >
              {req.isRequired ? "Wajib" : "Opsional"}
            </span>
            {req.documentsCount > 0 && (
              <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-medium text-warning-text tabular-nums">
                Dipakai di {req.documentsCount} dokumen order
              </span>
            )}
          </div>
          {req.description && <p className="text-sm text-slate">{req.description}</p>}
          <p className="text-xs text-slate tabular-nums">
            Format: {req.acceptedMime.map((m) => documentMimeShortLabels[m] ?? m).join(", ") || "—"}{" "}
            · Maks. {req.maxFiles} berkas · Urutan {req.sortOrder}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline-navy"
            size="sm"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? (
              <>
                <ChevronUp aria-hidden className="size-3.5" /> Tutup
              </>
            ) : (
              <>
                <ChevronDown aria-hidden className="size-3.5" /> Ubah
              </>
            )}
          </Button>

          {req.documentsCount > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled
              title="Syarat dokumen yang sudah dipakai order tidak dapat dihapus."
            >
              <Trash2 aria-hidden className="size-3.5" /> Terkunci
            </Button>
          ) : confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <form action={deleteAction}>
                <Button type="submit" variant="destructive" size="sm" disabled={deletePending}>
                  {deletePending && <Loader2 aria-hidden className="size-3.5 animate-spin" />}
                  Yakin Hapus
                </Button>
              </form>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmDelete(false)}
                disabled={deletePending}
              >
                Batal
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-danger hover:bg-danger-soft hover:text-danger"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 aria-hidden className="size-3.5" /> Hapus
            </Button>
          )}
        </div>
      </div>

      {deleteState.status === "error" && (
        <div className="mt-3">
          <ServiceNotice state={deleteState} />
        </div>
      )}

      {expanded && (
        <form action={editAction} noValidate className="mt-4 space-y-4 border-t border-line pt-4">
          <ServiceNotice state={editState} />

          <div className="grid gap-4 md:grid-cols-[2fr_1fr_1fr]">
            <FieldShell id={`req-label-${req.id}`} label="Nama syarat" required error={err.label}>
              <input
                id={`req-label-${req.id}`}
                name="label"
                type="text"
                required
                maxLength={SERVICE_LIMITS.requirementLabelMax}
                defaultValue={v.label ?? req.label}
                aria-invalid={err.label ? true : undefined}
                aria-describedby={err.label ? `req-label-${req.id}-error` : undefined}
                className={fieldInputClass}
              />
            </FieldShell>

            <FieldShell
              id={`req-maxFiles-${req.id}`}
              label="Maks. berkas"
              required
              error={err.maxFiles}
            >
              <input
                id={`req-maxFiles-${req.id}`}
                name="maxFiles"
                type="number"
                min={1}
                max={SERVICE_LIMITS.maxFilesMax}
                step={1}
                required
                defaultValue={v.maxFiles ?? String(req.maxFiles)}
                aria-invalid={err.maxFiles ? true : undefined}
                aria-describedby={err.maxFiles ? `req-maxFiles-${req.id}-error` : undefined}
                className={`${fieldInputClass} tabular-nums`}
              />
            </FieldShell>

            <FieldShell
              id={`req-sortOrder-${req.id}`}
              label="Urutan"
              required
              error={err.sortOrder}
            >
              <input
                id={`req-sortOrder-${req.id}`}
                name="sortOrder"
                type="number"
                min={0}
                max={SERVICE_LIMITS.sortOrderMax}
                step={1}
                required
                defaultValue={v.sortOrder ?? String(req.sortOrder)}
                aria-invalid={err.sortOrder ? true : undefined}
                aria-describedby={err.sortOrder ? `req-sortOrder-${req.id}-error` : undefined}
                className={`${fieldInputClass} tabular-nums`}
              />
            </FieldShell>
          </div>

          <FieldShell
            id={`req-desc-${req.id}`}
            label="Keterangan"
            hint="Opsional, membantu klien menyiapkan dokumen dengan benar."
            error={err.description}
          >
            <input
              id={`req-desc-${req.id}`}
              name="description"
              type="text"
              maxLength={SERVICE_LIMITS.requirementDescriptionMax}
              defaultValue={v.description ?? req.description ?? ""}
              aria-invalid={err.description ? true : undefined}
              aria-describedby={err.description ? `req-desc-${req.id}-error` : undefined}
              className={fieldInputClass}
            />
          </FieldShell>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <span className="block text-sm font-medium text-charcoal">
                Format dokumen diterima <span className="text-danger">*</span>
              </span>
              <div className="mt-2 flex flex-wrap gap-4">
                {DOCUMENT_MIME_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className="inline-flex items-center gap-2 text-sm text-charcoal"
                  >
                    <input
                      type="checkbox"
                      name="acceptedMime"
                      value={opt.value}
                      defaultChecked={selectedMimes.includes(opt.value)}
                      className="size-4 accent-navy-900"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
              {err.acceptedMime && <p className="mt-1.5 text-xs text-danger">{err.acceptedMime}</p>}
            </div>

            <div className="flex items-end">
              <label className="inline-flex items-center gap-2.5 text-sm text-charcoal">
                <input
                  type="checkbox"
                  name="isRequired"
                  defaultChecked={requiredChecked}
                  className="size-4 accent-navy-900"
                />
                <span>Wajib diunggah oleh klien</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SaveButton pending={editPending}>Simpan Syarat</SaveButton>
          </div>
        </form>
      )}
    </li>
  );
}

function AddRequirementForm({
  packageId,
  nextSortOrder,
}: {
  packageId: string;
  nextSortOrder: number;
}) {
  const [state, action, pending] = useActionState(
    createRequirementAction.bind(null, packageId),
    idleServiceForm,
  );

  const v = state.values ?? {};
  const err = state.errors ?? {};
  const defaultMimes =
    v.acceptedMime !== undefined
      ? v.acceptedMime.split(",").filter(Boolean)
      : ["application/pdf", "image/jpeg", "image/png"];
  const requiredChecked = v.isRequired !== undefined ? v.isRequired === "on" : true;

  return (
    <div className="rounded-lg border border-line bg-ivory/60 p-5">
      <h3 className="flex items-center gap-2 text-lg text-navy-900">
        <Plus aria-hidden className="size-4 text-gold-700" />
        Tambah Syarat Dokumen
      </h3>

      <div className="mt-3">
        <ServiceNotice state={state} />
      </div>

      {/* Remount form hanya saat savedAt berubah agar input kembali kosong setelah berhasil. */}
      <form key={state.savedAt ?? 0} action={action} noValidate className="mt-4 space-y-4">
        <div className="grid gap-4 md:grid-cols-[2fr_1fr_1fr]">
          <FieldShell id="new-req-label" label="Nama syarat" required error={err.label}>
            <input
              id="new-req-label"
              name="label"
              type="text"
              required
              placeholder="Contoh: KTP seluruh pendiri/pengurus"
              maxLength={SERVICE_LIMITS.requirementLabelMax}
              defaultValue={v.label ?? ""}
              aria-invalid={err.label ? true : undefined}
              aria-describedby={err.label ? "new-req-label-error" : undefined}
              className={fieldInputClass}
            />
          </FieldShell>

          <FieldShell id="new-req-maxFiles" label="Maks. berkas" required error={err.maxFiles}>
            <input
              id="new-req-maxFiles"
              name="maxFiles"
              type="number"
              min={1}
              max={SERVICE_LIMITS.maxFilesMax}
              step={1}
              required
              defaultValue={v.maxFiles ?? "1"}
              aria-invalid={err.maxFiles ? true : undefined}
              aria-describedby={err.maxFiles ? "new-req-maxFiles-error" : undefined}
              className={`${fieldInputClass} tabular-nums`}
            />
          </FieldShell>

          <FieldShell id="new-req-sortOrder" label="Urutan" required error={err.sortOrder}>
            <input
              id="new-req-sortOrder"
              name="sortOrder"
              type="number"
              min={0}
              max={SERVICE_LIMITS.sortOrderMax}
              step={1}
              required
              defaultValue={v.sortOrder ?? String(nextSortOrder)}
              aria-invalid={err.sortOrder ? true : undefined}
              aria-describedby={err.sortOrder ? "new-req-sortOrder-error" : undefined}
              className={`${fieldInputClass} tabular-nums`}
            />
          </FieldShell>
        </div>

        <FieldShell
          id="new-req-desc"
          label="Keterangan"
          hint="Opsional, mis. pindaian berwarna dan masih berlaku."
          error={err.description}
        >
          <input
            id="new-req-desc"
            name="description"
            type="text"
            maxLength={SERVICE_LIMITS.requirementDescriptionMax}
            defaultValue={v.description ?? ""}
            aria-invalid={err.description ? true : undefined}
            aria-describedby={err.description ? "new-req-desc-error" : undefined}
            className={fieldInputClass}
          />
        </FieldShell>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <span className="block text-sm font-medium text-charcoal">
              Format dokumen diterima <span className="text-danger">*</span>
            </span>
            <div className="mt-2 flex flex-wrap gap-4">
              {DOCUMENT_MIME_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className="inline-flex items-center gap-2 text-sm text-charcoal"
                >
                  <input
                    type="checkbox"
                    name="acceptedMime"
                    value={opt.value}
                    defaultChecked={defaultMimes.includes(opt.value)}
                    className="size-4 accent-navy-900"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
            {err.acceptedMime && <p className="mt-1.5 text-xs text-danger">{err.acceptedMime}</p>}
          </div>

          <div className="flex items-end">
            <label className="inline-flex items-center gap-2.5 text-sm text-charcoal">
              <input
                type="checkbox"
                name="isRequired"
                defaultChecked={requiredChecked}
                className="size-4 accent-navy-900"
              />
              <span>Wajib diunggah oleh klien</span>
            </label>
          </div>
        </div>

        <SaveButton pending={pending} variant="outline-navy">
          Tambah Syarat
        </SaveButton>
      </form>
    </div>
  );
}
