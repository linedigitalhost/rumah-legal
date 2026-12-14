import type { Metadata } from "next";
import { Suspense } from "react";

import { leadStatusLabels } from "@/lib/admin-labels";
import { requireRole } from "@/server/auth/session";
import { getDashboard } from "@/server/services/dashboard.service";

export const metadata: Metadata = { title: "Dashboard" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

export default function AdminHomePage() {
  return (
    <div className="space-y-8">
      <h1 className="heading-section text-3xl text-navy-900">Ringkasan</h1>
      <Suspense fallback={<p className="text-slate">Memuat…</p>}>
        <AdminHome />
      </Suspense>
    </div>
  );
}

async function AdminHome() {
  const user = await requireRole();
  const { stats, recentLeads } = await getDashboard(user);
  return (
    <>
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-lg border border-line bg-white p-5">
            <dt className="text-sm text-slate">{stat.label}</dt>
            <dd className="mt-2 text-3xl font-semibold text-navy-900">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="lead-terbaru" className="rounded-lg border border-line bg-white">
        <h2 id="lead-terbaru" className="border-b border-line px-5 py-4 text-lg text-navy-900">
          Lead terbaru
        </h2>
        {recentLeads.length === 0 ? (
          <p className="px-5 py-8 text-sm text-slate">Belum ada lead dari form kontak.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate">
                <tr>
                  {["Nama", "Minat layanan", "Status", "Diterima"].map((head) => (
                    <th key={head} scope="col" className="px-5 py-3 font-medium whitespace-nowrap">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentLeads.map((lead) => (
                  <tr key={lead.id} className="border-t border-line">
                    <td className="px-5 py-3 font-medium whitespace-nowrap text-navy-900">
                      {lead.name}
                    </td>
                    <td className="px-5 py-3">{lead.serviceInterest ?? "—"}</td>
                    <td className="px-5 py-3 whitespace-nowrap">{leadStatusLabels[lead.status]}</td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {dateFormat.format(lead.createdAt)} WITA
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
