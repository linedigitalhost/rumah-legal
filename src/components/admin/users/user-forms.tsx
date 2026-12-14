"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CheckCircle2, CircleAlert, KeyRound, Loader2, LogOut, ShieldAlert } from "lucide-react";

import {
  createStaffUserAction,
  revokeSessionsAction,
  sendPasswordResetAction,
  updateUserAction,
} from "@/app/(admin)/admin/pengguna/actions";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import type { Role } from "@/generated/prisma/enums";
import { roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";
import {
  ALL_ROLES,
  idleUserAdminForm,
  STAFF_ASSIGNABLE_ROLES,
  USER_LIMITS,
  type UserAdminFormState,
} from "@/lib/validation/user";

const inputClass =
  "mt-1.5 block w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm text-charcoal transition-colors placeholder:text-slate focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none aria-invalid:border-danger";

const roleDescriptions: Record<Role, string> = {
  STAFF: "Memproses order yang ditugaskan serta mengelola lead.",
  ADMIN: "Mengelola semua order, layanan & paket, lead, konten, dan properti.",
  DIRECTOR: "Akses lihat saja untuk ringkasan, order, lead, dan statistik.",
  SUPER_ADMIN: "Akses penuh termasuk mengelola akun pengguna dan peran staf.",
  CLIENT: "Akses portal klien untuk membuat dan memantau order pribadi.",
};

export function CreateStaffUserForm() {
  const [state, action, pending] = useActionState(createStaffUserAction, idleUserAdminForm);

  const v = state.values ?? {};
  const err = state.errors ?? {};

  return (
    <form
      action={action}
      noValidate
      className="space-y-6 rounded-lg border border-line bg-white p-6 md:p-8"
    >
      <UserNotice state={state} />

      <div className="grid gap-6 md:grid-cols-2">
        <Field id="user-name" label="Nama lengkap" required error={err.name}>
          <input
            id="user-name"
            name="name"
            type="text"
            required
            maxLength={USER_LIMITS.nameMax}
            defaultValue={v.name ?? ""}
            aria-invalid={err.name ? true : undefined}
            aria-describedby={err.name ? "user-name-error" : undefined}
            className={inputClass}
          />
        </Field>

        <Field
          id="user-email"
          label="Email kerja"
          required
          hint="Tautan untuk menyetel kata sandi akan dikirim ke email ini."
          error={err.email}
        >
          <input
            id="user-email"
            name="email"
            type="email"
            required
            maxLength={USER_LIMITS.emailMax}
            defaultValue={v.email ?? ""}
            aria-invalid={err.email ? true : undefined}
            aria-describedby={err.email ? "user-email-error" : undefined}
            className={inputClass}
          />
        </Field>

        <Field
          id="user-phone"
          label="Nomor telepon / WhatsApp"
          hint="Opsional, format Indonesia (mis. 081234567890)."
          error={err.phone}
        >
          <input
            id="user-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            maxLength={USER_LIMITS.phoneMax}
            placeholder="08xx xxxx xxxx"
            defaultValue={v.phone ?? ""}
            aria-invalid={err.phone ? true : undefined}
            aria-describedby={err.phone ? "user-phone-error" : undefined}
            className={inputClass}
          />
        </Field>

        <Field id="user-role" label="Peran staf" required error={err.role}>
          <select
            id="user-role"
            name="role"
            required
            defaultValue={v.role ?? "STAFF"}
            aria-invalid={err.role ? true : undefined}
            aria-describedby={err.role ? "user-role-error" : undefined}
            className={inputClass}
          >
            {STAFF_ASSIGNABLE_ROLES.map((role) => (
              <option key={role} value={role}>
                {roleLabels[role]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="rounded-md border border-line bg-ivory/60 p-4 text-xs leading-relaxed text-slate">
        <p className="font-medium text-navy-900">Ringkasan hak akses peran:</p>
        <ul className="mt-2 space-y-1">
          {STAFF_ASSIGNABLE_ROLES.map((role) => (
            <li key={role}>
              <span className="font-medium text-charcoal">{roleLabels[role]}:</span>{" "}
              {roleDescriptions[role]}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-charcoal">
          Saat masuk pertama kali, staf wajib mengaktifkan verifikasi dua langkah (2FA).
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <Button type="submit" size="cta" disabled={pending}>
          {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
          Tambah Staf & Kirim Tautan
        </Button>
        <Button asChild variant="outline-navy" size="cta">
          <Link href="/admin/pengguna">Kembali ke Daftar Pengguna</Link>
        </Button>
      </div>
    </form>
  );
}

export function UpdateUserForm({
  user,
  isSelf,
  isLastActiveSuperAdmin,
}: {
  user: {
    id: string;
    name: string;
    phone: string | null;
    role: Role;
    isActive: boolean;
  };
  isSelf: boolean;
  isLastActiveSuperAdmin: boolean;
}) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    updateUserAction.bind(null, user.id),
    idleUserAdminForm,
  );

  const v = state.values ?? {};
  const err = state.errors ?? {};
  const lockRoleAndStatus = isSelf || isLastActiveSuperAdmin;
  const activeChecked = v.isActive !== undefined ? v.isActive === "on" : user.isActive;

  return (
    <div className="space-y-6 rounded-lg border border-line bg-white p-6">
      <h2 className="text-xl text-navy-900">Pengaturan Akun & Peran</h2>

      <UserNotice state={state} />

      {lockRoleAndStatus && (
        <div className="flex items-start gap-3 rounded-md border border-warning/30 bg-warning-soft p-3.5 text-xs leading-relaxed text-warning-text">
          <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
          <span>
            {isSelf
              ? "Anda sedang melihat akun Anda sendiri. Peran dan status aktif dikunci agar Anda tidak kehilangan akses."
              : "Ini adalah satu-satunya Super Admin yang aktif. Peran dan status aktif dikunci."}
          </span>
        </div>
      )}

      {/* Key mengikuti data server terbaru agar form tidak kembali ke nilai lama saat submit berulang. */}
      <form
        key={`${user.name}|${user.phone ?? ""}|${user.role}|${String(user.isActive)}`}
        action={action}
        onSubmit={onSubmit}
        noValidate
        className="space-y-6"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="edit-user-name" label="Nama lengkap" required error={err.name}>
            <input
              id="edit-user-name"
              name="name"
              type="text"
              required
              maxLength={USER_LIMITS.nameMax}
              defaultValue={v.name ?? user.name}
              aria-invalid={err.name ? true : undefined}
              aria-describedby={err.name ? "edit-user-name-error" : undefined}
              className={inputClass}
            />
          </Field>

          <Field
            id="edit-user-phone"
            label="Nomor telepon / WhatsApp"
            hint="Opsional, format Indonesia."
            error={err.phone}
          >
            <input
              id="edit-user-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              maxLength={USER_LIMITS.phoneMax}
              defaultValue={v.phone ?? user.phone ?? ""}
              aria-invalid={err.phone ? true : undefined}
              aria-describedby={err.phone ? "edit-user-phone-error" : undefined}
              className={inputClass}
            />
          </Field>
        </div>

        <Field
          id="edit-user-role"
          label="Peran pengguna"
          required
          hint={roleDescriptions[user.role]}
          error={err.role}
        >
          {lockRoleAndStatus ? (
            <>
              <input type="hidden" name="role" value={user.role} />
              <input
                id="edit-user-role"
                type="text"
                readOnly
                value={roleLabels[user.role]}
                className={`${inputClass} bg-ivory/60 text-slate`}
              />
            </>
          ) : (
            <select
              id="edit-user-role"
              name="role"
              required
              defaultValue={v.role ?? user.role}
              aria-invalid={err.role ? true : undefined}
              aria-describedby={err.role ? "edit-user-role-error" : undefined}
              className={inputClass}
            >
              {ALL_ROLES.map((role) => (
                <option key={role} value={role}>
                  {roleLabels[role]}
                </option>
              ))}
            </select>
          )}
        </Field>

        <div className="rounded-md border border-line bg-ivory/60 p-4">
          {lockRoleAndStatus ? (
            <>
              <input type="hidden" name="isActive" value="on" />
              <p className="text-sm font-medium text-navy-900">Akun aktif (terkunci)</p>
              <p className="mt-0.5 text-xs text-slate">
                Status aktif dipertahankan untuk menjaga akses Super Admin.
              </p>
            </>
          ) : (
            <label className="flex items-start gap-3 text-sm text-charcoal">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={activeChecked}
                className="mt-0.5 size-4 shrink-0 accent-navy-900"
              />
              <span>
                <span className="block font-medium text-navy-900">Akun aktif</span>
                <span className="mt-0.5 block text-xs text-slate">
                  Menonaktifkan akun akan langsung mencabut sesi aktif dan menolak login baru tanpa
                  menghapus riwayat data.
                </span>
              </span>
            </label>
          )}
        </div>

        <Button type="submit" size="cta" disabled={pending}>
          {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
          Simpan Perubahan
        </Button>
      </form>
    </div>
  );
}

export function UserSecurityActions({
  userId,
  isActive,
  isSelf,
  activeSessions,
}: {
  userId: string;
  isActive: boolean;
  isSelf: boolean;
  activeSessions: number;
}) {
  const [resetState, resetAction, resetPending] = useActionState(
    sendPasswordResetAction.bind(null, userId),
    idleUserAdminForm,
  );
  const [revokeState, revokeAction, revokePending] = useActionState(
    revokeSessionsAction.bind(null, userId),
    idleUserAdminForm,
  );

  return (
    <div className="space-y-4 rounded-lg border border-line bg-white p-6">
      <h2 className="text-xl text-navy-900">Tindakan Keamanan</h2>

      <UserNotice state={resetState} />
      <UserNotice state={revokeState} />

      {isActive ? (
        <form action={resetAction} className="space-y-2">
          <p className="text-xs leading-relaxed text-slate">
            Kirim tautan penyetelan kata sandi ke email pengguna (berlaku 1 jam).
          </p>
          <Button
            type="submit"
            variant="outline-navy"
            size="sm"
            className="w-full"
            disabled={resetPending}
          >
            {resetPending ? (
              <Loader2 aria-hidden className="size-3.5 animate-spin" />
            ) : (
              <KeyRound aria-hidden className="size-3.5" />
            )}
            Kirim Tautan Setel Sandi
          </Button>
        </form>
      ) : (
        <p className="text-xs text-slate">
          Akun nonaktif tidak dapat menerima tautan setel kata sandi.
        </p>
      )}

      {!isSelf && (
        <form action={revokeAction} className="space-y-2 border-t border-line pt-4">
          <p className="text-xs leading-relaxed text-slate tabular-nums">
            Sesi aktif saat ini: <span className="font-medium text-charcoal">{activeSessions}</span>
          </p>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="w-full text-danger hover:bg-danger-soft hover:text-danger"
            disabled={revokePending || activeSessions === 0}
          >
            {revokePending ? (
              <Loader2 aria-hidden className="size-3.5 animate-spin" />
            ) : (
              <LogOut aria-hidden className="size-3.5" />
            )}
            Cabut Semua Sesi Aktif
          </Button>
        </form>
      )}
    </div>
  );
}

function UserNotice({ state }: { state: UserAdminFormState }) {
  if (!state.message || state.status === "idle") return null;
  const ok = state.status === "success";
  const Icon = ok ? CheckCircle2 : CircleAlert;
  return (
    <div
      role={ok ? "status" : "alert"}
      className={cn(
        "flex items-start gap-3 rounded-md border p-4 text-sm",
        ok
          ? "border-success/30 bg-success-soft text-success-text"
          : "border-danger/30 bg-danger-soft text-danger",
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <span>{state.message}</span>
    </div>
  );
}

function Field({
  id,
  label,
  required,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-charcoal">
        {label}
        {required && <span className="ml-1 text-danger">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-slate">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
