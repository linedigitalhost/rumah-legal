import type { OrderStatus } from "@/generated/prisma/client";
import { orderStatusLabels } from "@/lib/labels";
import { ORDER_STATUSES } from "@/lib/order-status";

export type MonthBucketSpec = {
  monthKey: string;
  shortLabel: string;
  fullLabel: string;
};

const WITA_MONTH_YEAR_NUM = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Makassar",
  year: "numeric",
  month: "2-digit",
});

const WITA_SHORT_MONTH = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Makassar",
  month: "short",
  year: "2-digit",
});

const WITA_FULL_MONTH = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Makassar",
  month: "long",
  year: "numeric",
});

/**
 * Menghasilkan daftar `count` bulan terakhir (kronologis) dalam zona waktu WITA (`Asia/Makassar`)
 * serta batas awal UTC (`windowStartUtc`) untuk query SQL agregasi.
 */
export function buildWitaMonthWindow(referenceDate = new Date(), count = 6) {
  const safeCount = Math.max(1, Math.min(count, 24));
  const ymd = WITA_MONTH_YEAR_NUM.format(referenceDate); // e.g. "2026-12"
  const [yearStr, monthStr] = ymd.split("-");
  const baseYear = Number.parseInt(yearStr ?? "2026", 10);
  const baseMonthIndex = Number.parseInt(monthStr ?? "1", 10) - 1;

  const months: MonthBucketSpec[] = [];
  for (let offset = safeCount - 1; offset >= 0; offset--) {
    // 15th day UTC noon avoids any boundary shift across timezone conversions.
    const cursor = new Date(Date.UTC(baseYear, baseMonthIndex - offset, 15, 4, 0, 0));
    const ym = WITA_MONTH_YEAR_NUM.format(cursor);
    months.push({
      monthKey: ym,
      shortLabel: WITA_SHORT_MONTH.format(cursor),
      fullLabel: WITA_FULL_MONTH.format(cursor),
    });
  }

  // Start of first month in WITA (UTC+8 => 00:00 WITA = 16:00 UTC prev day; pad 1 day safely).
  const firstCursor = new Date(Date.UTC(baseYear, baseMonthIndex - (safeCount - 1), 1, 0, 0, 0));
  firstCursor.setUTCDate(firstCursor.getUTCDate() - 1);

  return {
    months,
    windowStartUtc: firstCursor,
  };
}

export type MonthlyRevenuePoint = MonthBucketSpec & {
  revenue: number;
  invoiceCount: number;
};

export function bucketMonthlyRevenue(
  months: readonly MonthBucketSpec[],
  rows: readonly { monthKey: string; revenue: number | bigint; invoiceCount: number | bigint }[],
): MonthlyRevenuePoint[] {
  const map = new Map<string, { revenue: number; invoiceCount: number }>();
  for (const row of rows) {
    map.set(row.monthKey, {
      revenue: Number(row.revenue),
      invoiceCount: Number(row.invoiceCount),
    });
  }

  return months.map((m) => {
    const found = map.get(m.monthKey);
    return {
      ...m,
      revenue: found?.revenue ?? 0,
      invoiceCount: found?.invoiceCount ?? 0,
    };
  });
}

export type MonthlyCountPoint = MonthBucketSpec & {
  count: number;
};

export function bucketMonthlyCounts(
  months: readonly MonthBucketSpec[],
  rows: readonly { monthKey: string; count: number | bigint }[],
): MonthlyCountPoint[] {
  const map = new Map<string, number>();
  for (const row of rows) {
    map.set(row.monthKey, Number(row.count));
  }

  return months.map((m) => ({
    ...m,
    count: map.get(m.monthKey) ?? 0,
  }));
}

export type OrderStatusStatRow = {
  status: OrderStatus;
  label: string;
  count: number;
  percent: number;
};

export function normalizeOrderStatusBreakdown(
  rows: readonly { status: OrderStatus; count: number }[],
): { total: number; items: OrderStatusStatRow[] } {
  const map = new Map<OrderStatus, number>();
  let total = 0;
  for (const row of rows) {
    map.set(row.status, row.count);
    total += row.count;
  }

  const items = ORDER_STATUSES.map((status) => {
    const count = map.get(status) ?? 0;
    const percent = total > 0 ? Math.round((count / total) * 100) : 0;
    return {
      status,
      label: orderStatusLabels[status],
      count,
      percent,
    };
  });

  return { total, items };
}
