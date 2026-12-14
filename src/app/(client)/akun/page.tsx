import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { isStaffRole, roleLabels } from "@/lib/roles";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Akun Saya" };

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="text-slate">Memuat…</p>}>
      <AccountContent />
    </Suspense>
  );
}

async function AccountContent() {
  const user = await requireUser("/akun");
  return (
    <div className="space-y-6">
      <h1 className="heading-section text-3xl text-navy-900">Halo, {user.name}</h1>
      <p className="text-slate">
        {user.email} · {roleLabels[user.role]}
      </p>
      <div className="flex flex-wrap gap-3">
        {isStaffRole(user.role) ? (
          <Button asChild size="cta">
            <Link href="/admin">Buka Dashboard</Link>
          </Button>
        ) : (
          <Button asChild size="cta">
            <Link href="/akun/order/baru">Ajukan Order Baru</Link>
          </Button>
        )}
        <Button asChild size="cta" variant="outline">
          <Link href="/akun/keamanan">Keamanan Akun</Link>
        </Button>
      </div>
    </div>
  );
}
