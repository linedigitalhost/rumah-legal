import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { TwoFactorForm } from "@/components/auth/forms";
import { safeNextPath } from "@/lib/roles";

export const metadata: Metadata = { title: "Verifikasi Dua Langkah" };

type Props = PageProps<"/masuk/dua-langkah">;

export default function TwoFactorPage({ searchParams }: Props) {
  return (
    <AuthCard title="Verifikasi dua langkah" intro="Masukkan kode dari aplikasi autentikator Anda.">
      <Suspense fallback={<p className="text-sm text-slate">Memuat…</p>}>
        <TwoFactorContent searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 text-center text-sm">
        <Link href="/masuk" className="text-slate underline underline-offset-4">
          Kembali ke halaman masuk
        </Link>
      </p>
    </AuthCard>
  );
}

async function TwoFactorContent({ searchParams }: Pick<Props, "searchParams">) {
  const { next } = await searchParams;
  return <TwoFactorForm next={safeNextPath(next, "")} />;
}
