import "server-only";

import type { AppRole } from "@/lib/roles";
import {
  bucketMonthlyCounts,
  bucketMonthlyRevenue,
  buildWitaMonthWindow,
  normalizeOrderStatusBreakdown,
} from "@/lib/stats";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";

export const STATS_VIEWERS: readonly AppRole[] = ["ADMIN", "DIRECTOR", "SUPER_ADMIN"];

/**
 * Mengambil statistik ringkas bisnis (baca saja, PRD A-07):
 * - Order per status
 * - Pendapatan invoice `PAID` per bulan (6 bulan terakhir, WITA)
 * - Jumlah lead masuk per bulan (6 bulan terakhir, WITA)
 */
export async function getAdminStatistics() {
  await requireRole(STATS_VIEWERS, "/admin/statistik");

  const { months, windowStartUtc } = buildWitaMonthWindow(new Date(), 6);
  const currentMonthKey = months[months.length - 1]?.monthKey ?? "";

  const [orderGroups, revenueRows, paidAggregate, leadRows, totalLeads, openLeads] =
    await Promise.all([
      db.order.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      db.$queryRaw<{ monthKey: string; revenue: bigint; invoiceCount: bigint }[]>`
        SELECT
          TO_CHAR(COALESCE("paidAt", "updatedAt") AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Makassar', 'YYYY-MM') AS "monthKey",
          COALESCE(SUM("amount"), 0)::bigint AS "revenue",
          COUNT(*)::bigint AS "invoiceCount"
        FROM "Invoice"
        WHERE "status" = 'PAID'
          AND COALESCE("paidAt", "updatedAt") >= ${windowStartUtc}
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      db.invoice.aggregate({
        where: { status: "PAID" },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      db.$queryRaw<{ monthKey: string; count: bigint }[]>`
        SELECT
          TO_CHAR("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Makassar', 'YYYY-MM') AS "monthKey",
          COUNT(*)::bigint AS "count"
        FROM "Lead"
        WHERE "createdAt" >= ${windowStartUtc}
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      db.lead.count(),
      db.lead.count({ where: { status: { in: ["NEW", "CONTACTED", "QUALIFIED"] } } }),
    ]);

  const orderBreakdown = normalizeOrderStatusBreakdown(
    orderGroups.map((g) => ({ status: g.status, count: g._count._all })),
  );
  const monthlyRevenue = bucketMonthlyRevenue(months, revenueRows);
  const monthlyLeads = bucketMonthlyCounts(months, leadRows);

  const currentMonthRevenue =
    monthlyRevenue.find((m) => m.monthKey === currentMonthKey)?.revenue ?? 0;

  return {
    summary: {
      totalOrders: orderBreakdown.total,
      completedOrders: orderBreakdown.items.find((i) => i.status === "COMPLETED")?.count ?? 0,
      totalPaidRevenue: paidAggregate._sum.amount ?? 0,
      totalPaidInvoices: paidAggregate._count._all,
      currentMonthRevenue,
      totalLeads,
      openLeads,
    },
    orderBreakdown,
    monthlyRevenue,
    monthlyLeads,
  };
}
