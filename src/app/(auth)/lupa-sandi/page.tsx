import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Lupa Kata Sandi" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Lupa kata sandi" intro="Kami akan mengirim tautan ke email Anda.">
      <ForgotPasswordForm />
      <p className="mt-6 text-center text-sm">
        <Link href="/masuk" className="text-slate underline underline-offset-4">
          Kembali ke halaman masuk
        </Link>
      </p>
    </AuthCard>
  );
}
