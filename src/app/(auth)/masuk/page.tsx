import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/forms";
import { safeNextPath } from "@/lib/roles";

export const metadata: Metadata = { title: "Masuk" };

type Props = PageProps<"/masuk">;

export default function SignInPage({ searchParams }: Props) {
  return (
    <AuthCard title="Masuk" intro="Akses akun klien atau dashboard staf.">
      <Suspense fallback={<p className="text-sm text-slate">Memuat…</p>}>
        <SignInContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function SignInContent({ searchParams }: Pick<Props, "searchParams">) {
  const { next, sandi } = await searchParams;
  const notice = sandi ? "Kata sandi tersimpan. Silakan masuk." : null;
  return (
    <>
      {notice && (
        <p role="status" className="mb-5 rounded-md border border-line bg-ivory p-4 text-sm">
          {notice}
        </p>
      )}
      <SignInForm next={safeNextPath(next, "")} />
    </>
  );
}
