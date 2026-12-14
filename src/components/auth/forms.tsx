"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  forgotPasswordAction,
  resetPasswordAction,
  signInAction,
  signUpAction,
  verifyBackupCodeAction,
  verifyTotpAction,
} from "@/app/(auth)/actions";
import { FormNotice, SubmitButton, TextField } from "@/components/auth/fields";
import { idle, PASSWORD_MIN } from "@/lib/validation/auth";

const link = "font-medium text-navy-900 underline decoration-gold-500 underline-offset-4";

export function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signInAction, idle);
  return (
    <form action={action} noValidate className="space-y-5">
      <FormNotice state={state} />
      <input type="hidden" name="next" value={next} />
      <TextField
        state={state}
        name="email"
        label="Email"
        type="email"
        autoComplete="username"
        required
      />
      <TextField
        state={state}
        name="password"
        label="Kata sandi"
        type="password"
        autoComplete="current-password"
        required
      />
      <p className="text-right text-sm">
        <Link href="/lupa-sandi" className={link}>
          Lupa kata sandi?
        </Link>
      </p>
      <SubmitButton pending={pending}>Masuk</SubmitButton>
      <p className="text-center text-sm text-slate">
        Belum punya akun?{" "}
        <Link href="/daftar" className={link}>
          Daftar
        </Link>
      </p>
    </form>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUpAction, idle);
  if (state.status === "success") return <FormNotice state={state} />;
  return (
    <form action={action} noValidate className="space-y-5">
      <FormNotice state={state} />
      <TextField state={state} name="name" label="Nama lengkap" autoComplete="name" required />
      <TextField
        state={state}
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
      />
      <TextField
        state={state}
        name="password"
        label={`Kata sandi (minimal ${PASSWORD_MIN} karakter)`}
        type="password"
        autoComplete="new-password"
        required
      />
      <div>
        <label className="flex gap-3 text-sm leading-relaxed text-charcoal">
          <input
            type="checkbox"
            name="consent"
            required
            defaultChecked={state.values?.consent === "on"}
            className="mt-1 size-4 shrink-0 accent-navy-900"
          />
          <span>
            Saya menyetujui{" "}
            <Link href="/syarat-ketentuan" className={link}>
              Syarat & Ketentuan
            </Link>{" "}
            serta{" "}
            <Link href="/kebijakan-privasi" className={link}>
              Kebijakan Privasi
            </Link>
            .
          </span>
        </label>
        {state.errors?.consent && (
          <p className="mt-2 text-sm text-danger">{state.errors.consent}</p>
        )}
      </div>
      <SubmitButton pending={pending}>Buat Akun</SubmitButton>
      <p className="text-center text-sm text-slate">
        Sudah punya akun?{" "}
        <Link href="/masuk" className={link}>
          Masuk
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, idle);
  if (state.status === "success") return <FormNotice state={state} />;
  return (
    <form action={action} noValidate className="space-y-5">
      <FormNotice state={state} />
      <TextField
        state={state}
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
      />
      <SubmitButton pending={pending}>Kirim Tautan</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, idle);
  return (
    <form action={action} noValidate className="space-y-5">
      <FormNotice state={state} />
      <input type="hidden" name="token" value={token} />
      <TextField
        state={state}
        name="password"
        label={`Kata sandi baru (minimal ${PASSWORD_MIN} karakter)`}
        type="password"
        autoComplete="new-password"
        required
      />
      <TextField
        state={state}
        name="confirm"
        label="Ulangi kata sandi baru"
        type="password"
        autoComplete="new-password"
        required
      />
      <SubmitButton pending={pending}>Simpan Kata Sandi</SubmitButton>
    </form>
  );
}

export function TwoFactorForm({ next }: { next: string }) {
  const [totp, totpAction, totpPending] = useActionState(verifyTotpAction, idle);
  const [backup, backupAction, backupPending] = useActionState(verifyBackupCodeAction, idle);
  return (
    <div className="space-y-8">
      <form action={totpAction} noValidate className="space-y-5">
        <FormNotice state={totp} />
        <input type="hidden" name="next" value={next} />
        <TextField
          state={totp}
          name="code"
          label="Kode 6 digit"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          required
        />
        <SubmitButton pending={totpPending}>Verifikasi</SubmitButton>
      </form>
      <details className="border-t border-line pt-5">
        <summary className="cursor-pointer text-sm font-medium text-navy-900">
          Tidak bisa membuka aplikasi autentikator?
        </summary>
        <form action={backupAction} noValidate className="mt-5 space-y-5">
          <FormNotice state={backup} />
          <input type="hidden" name="next" value={next} />
          <TextField
            state={backup}
            name="code"
            id="auth-backup"
            label="Kode cadangan"
            autoComplete="off"
            required
          />
          <SubmitButton pending={backupPending}>Pakai Kode Cadangan</SubmitButton>
        </form>
      </details>
    </div>
  );
}
