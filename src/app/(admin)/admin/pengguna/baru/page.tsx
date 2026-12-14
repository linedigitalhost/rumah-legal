import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { CreateStaffUserForm } from "@/components/admin/users/user-forms";
import { requireRole } from "@/server/auth/session";
import { USER_MANAGERS } from "@/server/services/user-admin.service";

export const metadata: Metadata = { title: "Tambah Staf" };

export default function NewStaffUserPage() {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/pengguna"
        className="inline-flex items-center gap-2 text-sm text-navy-700 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke daftar pengguna
      </Link>

      <div>
        <h1 className="heading-section text-3xl text-navy-900">Tambah Pengguna Staf</h1>
        <p className="mt-1.5 text-sm text-slate">
          Buat akun internal dan kirim tautan ke email kerja agar staf menyetel kata sandinya
          sendiri.
        </p>
      </div>

      <Suspense fallback={<p className="text-sm text-slate">Memuat formulir pengguna…</p>}>
        <NewStaffContent />
      </Suspense>
    </div>
  );
}

async function NewStaffContent() {
  await requireRole(USER_MANAGERS, "/admin/pengguna");
  return <CreateStaffUserForm />;
}
