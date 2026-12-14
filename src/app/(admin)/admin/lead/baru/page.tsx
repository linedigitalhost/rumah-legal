import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { ManualLeadForm } from "@/components/admin/leads/lead-forms";
import { requireRole } from "@/server/auth/session";
import { LEAD_MANAGERS, listLeadFormOptions } from "@/server/services/lead-admin.service";

export const metadata: Metadata = { title: "Catat Lead" };

export default function NewAdminLeadPage() {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/lead"
        className="inline-flex items-center gap-2 text-sm text-navy-700 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke daftar lead
      </Link>

      <div>
        <h1 className="heading-section text-3xl text-navy-900">Catat Lead Baru</h1>
        <p className="mt-1.5 text-sm text-slate">
          Catat calon klien yang menghubungi melalui WhatsApp, telepon, rujukan, atau datang ke
          kantor.
        </p>
      </div>

      <Suspense fallback={<p className="text-sm text-slate">Memuat formulir lead…</p>}>
        <NewLeadContent />
      </Suspense>
    </div>
  );
}

async function NewLeadContent() {
  await requireRole(LEAD_MANAGERS, "/admin/lead");
  const { assignees, categories } = await listLeadFormOptions();

  return <ManualLeadForm assignees={assignees} categories={categories} />;
}
