import type { Metadata } from "next";
import { Suspense } from "react";

import { ContentNav } from "@/components/admin/content/content-nav";
import { CreateTeamMemberForm, EditTeamMemberCard } from "@/components/admin/content/team-manager";
import { requireRole } from "@/server/auth/session";
import { CONTENT_MANAGERS, listAdminTeamMembers } from "@/server/services/content-admin.service";

export const metadata: Metadata = { title: "Kelola Tim" };

export default function AdminTeamPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-section text-3xl text-navy-900">Kelola Tim</h1>
        <p className="mt-1.5 text-sm text-slate">
          Atur daftar konsultan dan pengurus yang ditampilkan di halaman Tentang Kami.
        </p>
      </div>

      <ContentNav active="tim" />

      <Suspense fallback={<p className="text-sm text-slate">Memuat daftar tim…</p>}>
        <TeamContent />
      </Suspense>
    </div>
  );
}

async function TeamContent() {
  await requireRole(CONTENT_MANAGERS, "/admin/konten/tim");
  const members = await listAdminTeamMembers();

  return (
    <div className="space-y-6">
      <CreateTeamMemberForm />

      {members.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-8 text-center text-sm text-slate">
          Belum ada data anggota tim tersimpan.
        </div>
      ) : (
        <div className="space-y-4">
          {members.map((member) => (
            <EditTeamMemberCard key={member.id} member={member} />
          ))}
        </div>
      )}
    </div>
  );
}
