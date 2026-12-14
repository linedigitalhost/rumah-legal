import type { Metadata } from "next";
import Link from "next/link";

import { signOutAction } from "@/app/(client)/akun/actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Kerangka sementara; portal klien lengkap dikerjakan di Tahap 3.
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-ivory">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-4">
          <Link href="/" className="font-serif font-semibold text-navy-900">
            Rumah Legal Indonesia
          </Link>
          <form action={signOutAction}>
            <Button type="submit" variant="ghost">
              Keluar
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:py-10">{children}</main>
    </div>
  );
}
