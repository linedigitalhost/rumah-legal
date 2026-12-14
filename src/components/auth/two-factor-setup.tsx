"use client";

import { useActionState } from "react";

import { type TwoFactorSetup, twoFactorSetupAction } from "@/app/(client)/akun/actions";
import { SubmitButton, TextField } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { idle } from "@/lib/validation/auth";

export function TwoFactorSetupPanel({ isStaff, enabled }: { isStaff: boolean; enabled: boolean }) {
  const [setup, action, pending] = useActionState<TwoFactorSetup, FormData>(twoFactorSetupAction, {
    step: "password",
  });

  if (setup.step === "done") {
    const destination = isStaff ? "/admin" : "/akun";
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-md border border-success/30 bg-success/5 p-4 text-sm">
          Verifikasi dua langkah aktif. Simpan kode cadangan di bawah ini sekarang.
        </p>
        <BackupCodes codes={setup.backupCodes} />
        <Button asChild size="cta">
          {/* Navigasi dokumen penuh agar router cache tidak memutar ulang pengalihan sebelum cookie 2FA baru terbaca. */}
          <a href={destination}>Lanjutkan</a>
        </Button>
      </div>
    );
  }

  if (enabled && setup.step === "password") {
    return (
      <p className="rounded-md border border-success/30 bg-success/5 p-4 text-sm">
        Verifikasi dua langkah sudah aktif pada akun ini.
      </p>
    );
  }

  const error = setup.error && (
    <p role="alert" className="text-sm text-danger">
      {setup.error}
    </p>
  );

  if (setup.step === "verify") {
    return (
      <div className="space-y-5">
        <ol className="list-decimal space-y-1 pl-5 text-sm text-charcoal">
          <li>Buka aplikasi autentikator (Google Authenticator, Authy, atau sejenisnya).</li>
          <li>Pindai kode QR, atau ketik kunci di bawahnya.</li>
          <li>Masukkan 6 digit kode yang muncul.</li>
        </ol>
        {/* eslint-disable-next-line @next/next/no-img-element -- data URI, tidak perlu optimasi */}
        <img src={setup.qr} alt="Kode QR untuk aplikasi autentikator" width={220} height={220} />
        <p className="font-mono text-sm break-all">{setup.secret}</p>
        <form action={action} noValidate className="space-y-4">
          {error}
          <TextField
            state={idle}
            name="code"
            label="Kode 6 digit"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            required
          />
          <SubmitButton pending={pending}>Konfirmasi</SubmitButton>
        </form>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="space-y-4">
      <p className="text-sm text-slate">
        {isStaff
          ? "Akun staf wajib mengaktifkan verifikasi dua langkah sebelum membuka dashboard."
          : "Verifikasi dua langkah menambah lapisan keamanan untuk akun Anda."}
      </p>
      {error}
      <TextField
        state={idle}
        name="password"
        label="Konfirmasi kata sandi Anda"
        type="password"
        autoComplete="current-password"
        required
      />
      <SubmitButton pending={pending}>Aktifkan Verifikasi Dua Langkah</SubmitButton>
    </form>
  );
}

function BackupCodes({ codes }: { codes: string[] }) {
  return (
    <>
      <p className="text-sm text-slate">
        Setiap kode hanya dapat dipakai sekali bila Anda kehilangan ponsel. Kode tidak akan
        ditampilkan lagi.
      </p>
      <ul className="grid grid-cols-2 gap-2 rounded-md border border-line bg-ivory p-4 font-mono text-sm">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
    </>
  );
}
