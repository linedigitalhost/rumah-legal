import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/forms";

// Token ada di URL: jangan bocorkan lewat header Referer.
export const metadata: Metadata = { title: "Setel Kata Sandi", referrer: "no-referrer" };

type Props = PageProps<"/setel-sandi">;

export default function ResetPasswordPage({ searchParams }: Props) {
  return (
    <AuthCard title="Setel kata sandi">
      <Suspense>
        <ResetContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function ResetContent({ searchParams }: Pick<Props, "searchParams">) {
  const { token, error } = await searchParams;
  if (error || typeof token !== "string") {
    return (
      <p className="text-sm text-slate">
        Tautan tidak berlaku atau sudah kedaluwarsa.{" "}
        <Link href="/lupa-sandi" className="font-medium text-navy-900 underline underline-offset-4">
          Minta tautan baru
        </Link>
        .
      </p>
    );
  }
  return <ResetPasswordForm token={token} />;
}
