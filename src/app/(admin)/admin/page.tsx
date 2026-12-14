import type { Metadata } from "next";
import { Suspense } from "react";

import { roleLabels } from "@/lib/roles";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

export default function AdminHomePage() {
  return (
    <Suspense fallback={<p className="text-slate">Memuat…</p>}>
      <AdminHome />
    </Suspense>
  );
}

async function AdminHome() {
  const user = await requireRole();
  return (
    <div className="space-y-3">
      <h1 className="heading-section text-3xl text-navy-900">Dashboard</h1>
      <p className="text-slate">
        {user.name} · {roleLabels[user.role]}
      </p>
    </div>
  );
}
