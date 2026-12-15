import type { Metadata } from "next";
import { Suspense } from "react";
import { BarChart3, ClipboardCheck, Inbox, Wallet } from "lucide-react";

import {
  MonthlyLeadsChart,
  MonthlyRevenueChart,
  OrderStatusBars,
} from "@/components/admin/stats/stats-charts";
import { formatRupiah } from "@/lib/money";
import { requireRole } from "@/server/auth/session";
import { getAdminStatistics, STATS_VIEWERS } from "@/server/services/stats.service";

export const metadata: Metadata = { title: "Statistik & Laporan" };

export default function AdminStatistikPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate">Memuat statistik…</p>}>
      <AdminStatistikContent />
    </Suspense>
  );
}

async function AdminStatistikContent() {
  await requireRole(STATS_VIEWERS, "/admin/statistik");
  const stats = await getAdminStatistics();

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="heading-section text-2xl text-navy-900 sm:text-3xl">
          Statistik &amp; Laporan
        </h1>
        <p className="text-sm text-slate">
          Ringkasan order, pendapatan invoice berstatus Lunas, dan lead masuk (baca saja, zona waktu
          WITA).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={ClipboardCheck}
          label="Total Order"
          value={String(stats.summary.totalOrders)}
          sub={`${stats.summary.completedOrders} selesai`}
        />
        <KpiCard
          icon={Wallet}
          label="Total Pendapatan Lunas"
          value={formatRupiah(stats.summary.totalPaidRevenue)}
          sub={`${stats.summary.totalPaidInvoices} invoice PAID`}
          accent
        />
        <KpiCard
          icon={BarChart3}
          label="Pendapatan Bulan Ini"
          value={formatRupiah(stats.summary.currentMonthRevenue)}
          sub="Berdasarkan tanggal lunas WITA"
        />
        <KpiCard
          icon={Inbox}
          label="Total Lead Masuk"
          value={String(stats.summary.totalLeads)}
          sub={`${stats.summary.openLeads} prospek aktif`}
        />
      </div>

      <section
        aria-labelledby="stats-order-status-heading"
        className="space-y-4 rounded-lg border border-line bg-white p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="stats-order-status-heading" className="text-lg font-medium text-navy-900">
            Order per Status
          </h2>
          <span className="text-xs text-slate tabular-nums">
            Total {stats.orderBreakdown.total} order
          </span>
        </div>
        <OrderStatusBars items={stats.orderBreakdown.items} total={stats.orderBreakdown.total} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="stats-revenue-heading"
          className="space-y-4 rounded-lg border border-line bg-white p-6"
        >
          <div>
            <h2 id="stats-revenue-heading" className="text-lg font-medium text-navy-900">
              Pendapatan Lunas per Bulan
            </h2>
            <p className="mt-0.5 text-xs text-slate">
              Akumulasi invoice berstatus Lunas (PAID) 6 bulan terakhir (tanpa PPN).
            </p>
          </div>
          <MonthlyRevenueChart data={stats.monthlyRevenue} />
        </section>

        <section
          aria-labelledby="stats-leads-heading"
          className="space-y-4 rounded-lg border border-line bg-white p-6"
        >
          <div>
            <h2 id="stats-leads-heading" className="text-lg font-medium text-navy-900">
              Lead per Bulan
            </h2>
            <p className="mt-0.5 text-xs text-slate">
              Pertanyaan dan prospek masuk 6 bulan terakhir.
            </p>
          </div>
          <MonthlyLeadsChart data={stats.monthlyLeads} />
        </section>
      </div>
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  accent = false,
}: {
  icon: typeof BarChart3;
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
}) {
  return (
    <div
      className={
        accent
          ? "rounded-lg border border-gold-500 bg-ivory p-5"
          : "rounded-lg border border-line bg-white p-5"
      }
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate">{label}</p>
        <Icon aria-hidden className="size-4 text-gold-700" />
      </div>
      <p className="mt-2 font-serif text-xl font-semibold text-navy-900 tabular-nums sm:text-2xl">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate">{sub}</p>
    </div>
  );
}
