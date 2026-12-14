import type { Metadata } from "next";
import Link from "next/link";

import { signOutAction } from "@/app/(client)/akun/actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Kerangka sementara; layout dashboard lengkap = task 2.2. Akses diperiksa di tiap halaman.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-ivory">
      <header className="bg-navy-900 text-ivory">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <Link href="/admin" className="font-serif font-semibold">
            Dashboard Rumah Legal
          </Link>
          <form action={signOutAction}>
            <Button type="submit" variant="outline" className="text-navy-900">
              Keluar
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10">{children}</main>
    </div>
  );
}
