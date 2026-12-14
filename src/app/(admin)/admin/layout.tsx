import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { signOutAction } from "@/app/(client)/akun/actions";
import { AdminMobileNav } from "@/components/admin/admin-mobile-nav";
import { AdminNav } from "@/components/admin/admin-nav";
import { Button } from "@/components/ui/button";
import { roleLabels } from "@/lib/roles";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Menu disaring menurut peran hanya untuk tampilan. Akses tetap diperiksa oleh
// requireRole() di setiap halaman dan service — layout tidak dirender ulang tiap navigasi.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-ivory lg:grid lg:grid-cols-[16rem_1fr]">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-navy-900"
      >
        Lewati ke konten
      </a>

      <aside className="hidden bg-navy-900 text-ivory lg:block">
        <div className="sticky top-0 flex h-dvh flex-col gap-6 overflow-y-auto p-4">
          <Brand />
          <Suspense>
            <SidebarNav />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="flex items-center gap-3 bg-navy-900 px-4 py-3 text-ivory lg:border-b lg:border-line lg:bg-white lg:px-8 lg:text-charcoal">
          <Suspense fallback={<span className="size-10 lg:hidden" />}>
            <MobileMenu />
          </Suspense>
          <div className="lg:hidden">
            <Brand />
          </div>
          <div className="ml-auto flex items-center gap-4">
            <Suspense>
              <UserInfo />
            </Suspense>
            <form action={signOutAction}>
              <Button type="submit" variant="outline" className="text-navy-900">
                Keluar
              </Button>
            </form>
          </div>
        </header>
        <main id="konten" className="w-full max-w-6xl px-4 py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function Brand() {
  return (
    <Link href="/admin" className="px-3 font-serif text-lg font-semibold">
      Rumah Legal
    </Link>
  );
}

async function SidebarNav() {
  const user = await requireRole();
  return <AdminNav role={user.role} />;
}

async function MobileMenu() {
  const user = await requireRole();
  return <AdminMobileNav role={user.role} />;
}

async function UserInfo() {
  const user = await requireRole();
  return (
    <p className="hidden text-right text-sm leading-tight sm:block">
      <span className="block font-medium">{user.name}</span>
      <span className="text-navy-200 lg:text-slate">{roleLabels[user.role]}</span>
    </p>
  );
}
