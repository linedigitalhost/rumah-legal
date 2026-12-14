"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import {
  createTeamMemberAction,
  deleteTeamMemberAction,
  updateTeamMemberAction,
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

export type TeamMemberRow = {
  id: string;
  name: string;
  position: string;
  bio: string | null;
  photoId: string | null;
  sortOrder: number;
  isActive: boolean;
};

export function CreateTeamMemberForm() {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    createTeamMemberAction,
    idleServiceForm,
  );
  const err = state.errors ?? {};
  const v = state.values ?? {};

  return (
    <form
      key={state.savedAt ?? "create-team"}
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-5 rounded-lg border border-line bg-white p-6"
    >
      <div>
        <h2 className="font-serif text-xl text-navy-900">Tambah Anggota Tim</h2>
        <p className="mt-1 text-xs text-slate">
          Tambahkan hanya profil personel resmi yang ditampilkan di halaman Tentang Kami.
        </p>
      </div>

      <ServiceNotice state={state} />

      <div className="grid gap-4 md:grid-cols-2">
        <FieldShell id="new-m-name" label="Nama Lengkap & Gelar" required error={err.name}>
          <input
            id="new-m-name"
            name="name"
            type="text"
            required
            maxLength={CONTENT_LIMITS.teamNameMax}
            defaultValue={v.name ?? ""}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id="new-m-pos" label="Jabatan" required error={err.position}>
          <input
            id="new-m-pos"
            name="position"
            type="text"
            required
            maxLength={CONTENT_LIMITS.positionMax}
            defaultValue={v.position ?? ""}
            className={fieldInputClass}
          />
        </FieldShell>
      </div>

      <FieldShell id="new-m-bio" label="Profil Singkat (Opsional)" error={err.bio}>
        <textarea
          id="new-m-bio"
          name="bio"
          rows={3}
          maxLength={CONTENT_LIMITS.bioMax}
          defaultValue={v.bio ?? ""}
          className={fieldInputClass}
        />
      </FieldShell>

      <PublicImagePicker
        name="photoId"
        initialImageId={v.photoId ?? null}
        label="Foto Anggota Tim (Opsional)"
        error={err.photoId}
      />

      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <FieldShell id="new-m-sort" label="Urutan Tampil" error={err.sortOrder}>
          <input
            id="new-m-sort"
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
          <span className="font-medium text-charcoal">Tampilkan di Tentang Kami</span>
        </label>
      </div>

      <SaveButton pending={pending}>Tambah Anggota Tim</SaveButton>
    </form>
  );
}

export function EditTeamMemberCard({ member }: { member: TeamMemberRow }) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    updateTeamMemberAction.bind(null, member.id),
    idleServiceForm,
  );
  const [deleting, startDelete] = useTransition();
  const [delError, setDelError] = useState<string | null>(null);

  const err = state.errors ?? {};
  const v = state.values ?? {};
  const activeChecked = v.isActive !== undefined ? v.isActive === "on" : member.isActive;

  return (
    <form
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-4 rounded-lg border border-line bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-navy-900">
          {member.name} — {member.position}
        </span>
        <span className="text-xs text-slate">
          {member.isActive ? "Aktif di Tentang Kami" : "Nonaktif (tersembunyi)"}
        </span>
      </div>

      <ServiceNotice state={state} />
      {delError && (
        <p role="alert" className="text-xs text-danger">
          {delError}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <FieldShell id={`m-name-${member.id}`} label="Nama" required error={err.name}>
          <input
            id={`m-name-${member.id}`}
            name="name"
            type="text"
            required
            maxLength={CONTENT_LIMITS.teamNameMax}
            defaultValue={v.name ?? member.name}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id={`m-pos-${member.id}`} label="Jabatan" required error={err.position}>
          <input
            id={`m-pos-${member.id}`}
            name="position"
            type="text"
            required
            maxLength={CONTENT_LIMITS.positionMax}
            defaultValue={v.position ?? member.position}
            className={fieldInputClass}
          />
        </FieldShell>
      </div>

      <FieldShell id={`m-bio-${member.id}`} label="Profil Singkat" error={err.bio}>
        <textarea
          id={`m-bio-${member.id}`}
          name="bio"
          rows={3}
          maxLength={CONTENT_LIMITS.bioMax}
          defaultValue={v.bio ?? member.bio ?? ""}
          className={fieldInputClass}
        />
      </FieldShell>

      <PublicImagePicker
        name="photoId"
        initialImageId={v.photoId ?? member.photoId}
        label="Foto Anggota Tim (Opsional)"
        error={err.photoId}
      />

      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <FieldShell id={`m-sort-${member.id}`} label="Urutan Tampil" error={err.sortOrder}>
          <input
            id={`m-sort-${member.id}`}
            name="sortOrder"
            type="number"
            min={0}
            max={CONTENT_LIMITS.sortOrderMax}
            defaultValue={v.sortOrder ?? String(member.sortOrder)}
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
          <span className="font-medium text-charcoal">Tampilkan di Tentang Kami</span>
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
              const res = await deleteTeamMemberAction(member.id);
              if (!res.ok) setDelError(res.message ?? "Gagal menghapus anggota tim.");
            });
          }}
        >
          <Trash2 aria-hidden className="size-3.5" />
          Hapus Anggota Tim
        </Button>

        <SaveButton pending={pending} variant="outline-navy">
          Simpan Perubahan
        </SaveButton>
      </div>
    </form>
  );
}
