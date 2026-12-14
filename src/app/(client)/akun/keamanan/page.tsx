import type { Metadata } from "next";
import { Suspense } from "react";

import { TwoFactorSetupPanel } from "@/components/auth/two-factor-setup";
import { isStaffRole } from "@/lib/roles";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Keamanan Akun" };

export default function SecurityPage() {
  return (
    <div className="max-w-md space-y-6">
      <h1 className="heading-section text-3xl text-navy-900">Keamanan akun</h1>
      <Suspense fallback={<p className="text-slate">Memuat…</p>}>
        <SecurityContent />
      </Suspense>
    </div>
  );
}

async function SecurityContent() {
  const user = await requireUser("/akun/keamanan");
  // Selalu satu komponen: setelah aktivasi halaman dirender ulang oleh server, dan state
  // panel (kode cadangan) harus tetap bertahan.
  return <TwoFactorSetupPanel isStaff={isStaffRole(user.role)} enabled={user.twoFactorEnabled} />;
}
