import type { Metadata } from "next";
import Link from "next/link";

import { signOutAction } from "@/app/(client)/akun/actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-ivory">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <Link href="/" className="font-serif font-semibold text-navy-900">
            Rumah Legal Indonesia
          </Link>

          <nav aria-label="Menu akun" className="flex flex-wrap items-center gap-1 sm:gap-2">
            <Link
              href="/akun"
              className="rounded-md px-2.5 py-1.5 text-sm text-charcoal transition-colors hover:bg-ivory hover:text-navy-900"
            >
              Ringkasan
            </Link>
            <Link
              href="/akun/order"
              className="rounded-md px-2.5 py-1.5 text-sm text-charcoal transition-colors hover:bg-ivory hover:text-navy-900"
            >
              Order Saya
            </Link>
            <Link
              href="/akun/booking"
              className="rounded-md px-2.5 py-1.5 text-sm text-charcoal transition-colors hover:bg-ivory hover:text-navy-900"
            >
              Booking
            </Link>
            <Link
              href="/akun/keamanan"
              className="rounded-md px-2.5 py-1.5 text-sm text-charcoal transition-colors hover:bg-ivory hover:text-navy-900"
            >
              Keamanan
            </Link>
            <form action={signOutAction}>
              <Button type="submit" variant="ghost" size="sm">
                Keluar
              </Button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:py-10">{children}</main>
    </div>
  );
}
