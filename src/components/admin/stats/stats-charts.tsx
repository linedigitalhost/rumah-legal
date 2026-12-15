import { formatRupiah } from "@/lib/money";
import type { MonthlyCountPoint, MonthlyRevenuePoint, OrderStatusStatRow } from "@/lib/stats";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/generated/prisma/client";

const BAR_COLORS: Record<OrderStatus, string> = {
  DRAFT: "bg-slate/45",
  SUBMITTED: "bg-navy-700",
  VERIFYING: "bg-gold-500",
  NEEDS_REVISION: "bg-warning",
  IN_PROGRESS: "bg-navy-900",
  COMPLETED: "bg-success",
  REJECTED: "bg-danger",
  CANCELLED: "bg-slate/30",
};

export function OrderStatusBars({
  items,
  total,
}: {
  items: readonly OrderStatusStatRow[];
  total: number;
}) {
  if (total === 0) {
    return (
      <p className="rounded-md border border-dashed border-line bg-ivory/40 p-4 text-sm text-slate">
        Belum ada data order yang tercatat.
      </p>
    );
  }

  return (
    <div className="space-y-3" role="list" aria-label="Distribusi order per status">
      {items.map((item) => (
        <div key={item.status} role="listitem" className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-charcoal">{item.label}</span>
            <span className="text-slate tabular-nums">
              <strong className="font-semibold text-navy-900">{item.count}</strong> ({item.percent}
              %)
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-ivory">
            <div
              className={cn("h-full rounded-full transition-all", BAR_COLORS[item.status])}
              style={{ width: item.count > 0 ? `${Math.max(4, item.percent)}%` : "0%" }}
              aria-hidden
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MonthlyRevenueChart({ data }: { data: readonly MonthlyRevenuePoint[] }) {
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 0);
  const svgWidth = 540;
  const svgHeight = 200;
  const padX = 28;
  const padTop = 20;
  const chartHeight = 140;
  const colStep = (svgWidth - padX * 2) / Math.max(1, data.length);
  const barWidth = Math.min(44, colStep * 0.56);

  return (
    <div className="space-y-4">
      <div className="w-full overflow-hidden rounded-md border border-line bg-ivory/35 p-3">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-auto w-full"
          role="img"
          aria-label="Grafik pendapatan invoice lunas per bulan"
        >
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padTop + chartHeight * (1 - ratio);
            return (
              <line
                key={ratio}
                x1={padX}
                y1={y}
                x2={svgWidth - padX}
                y2={y}
                className="stroke-line"
                strokeDasharray="3 3"
                strokeWidth={1}
              />
            );
          })}
          <line
            x1={padX}
            y1={padTop + chartHeight}
            x2={svgWidth - padX}
            y2={padTop + chartHeight}
            className="stroke-line"
            strokeWidth={1.2}
          />

          {data.map((point, idx) => {
            const centerX = padX + colStep * idx + colStep / 2;
            const barHeight =
              maxRevenue > 0 && point.revenue > 0
                ? Math.max(8, (point.revenue / maxRevenue) * chartHeight)
                : 0;
            const y = padTop + chartHeight - barHeight;

            return (
              <g key={point.monthKey}>
                <title>
                  {point.fullLabel}: {formatRupiah(point.revenue)} ({point.invoiceCount} invoice)
                </title>
                <rect
                  x={centerX - barWidth / 2}
                  y={barHeight > 0 ? y : padTop + chartHeight - 2}
                  width={barWidth}
                  height={barHeight > 0 ? barHeight : 2}
                  rx={4}
                  className={barHeight > 0 ? "fill-navy-900" : "fill-line"}
                />
                <text
                  x={centerX}
                  y={padTop + chartHeight + 20}
                  textAnchor="middle"
                  className="fill-slate text-[11px]"
                >
                  {point.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <ul className="divide-y divide-line text-xs">
        {data.map((point) => (
          <li key={point.monthKey} className="flex items-center justify-between gap-2 py-2">
            <span className="text-slate">{point.fullLabel}</span>
            <span className="font-medium text-navy-900 tabular-nums">
              {formatRupiah(point.revenue)}{" "}
              <span className="font-normal text-slate">({point.invoiceCount} inv)</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MonthlyLeadsChart({ data }: { data: readonly MonthlyCountPoint[] }) {
  const maxCount = Math.max(...data.map((d) => d.count), 0);
  const svgWidth = 540;
  const svgHeight = 200;
  const padX = 28;
  const padTop = 24;
  const chartHeight = 136;
  const colStep = (svgWidth - padX * 2) / Math.max(1, data.length);
  const barWidth = Math.min(44, colStep * 0.56);

  return (
    <div className="space-y-4">
      <div className="w-full overflow-hidden rounded-md border border-line bg-ivory/35 p-3">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-auto w-full"
          role="img"
          aria-label="Grafik jumlah lead masuk per bulan"
        >
          {[0.5, 1].map((ratio) => {
            const y = padTop + chartHeight * (1 - ratio);
            return (
              <line
                key={ratio}
                x1={padX}
                y1={y}
                x2={svgWidth - padX}
                y2={y}
                className="stroke-line"
                strokeDasharray="3 3"
                strokeWidth={1}
              />
            );
          })}
          <line
            x1={padX}
            y1={padTop + chartHeight}
            x2={svgWidth - padX}
            y2={padTop + chartHeight}
            className="stroke-line"
            strokeWidth={1.2}
          />

          {data.map((point, idx) => {
            const centerX = padX + colStep * idx + colStep / 2;
            const barHeight =
              maxCount > 0 && point.count > 0
                ? Math.max(8, (point.count / maxCount) * chartHeight)
                : 0;
            const y = padTop + chartHeight - barHeight;

            return (
              <g key={point.monthKey}>
                <title>
                  {point.fullLabel}: {point.count} lead
                </title>
                <rect
                  x={centerX - barWidth / 2}
                  y={barHeight > 0 ? y : padTop + chartHeight - 2}
                  width={barWidth}
                  height={barHeight > 0 ? barHeight : 2}
                  rx={4}
                  className={barHeight > 0 ? "fill-gold-500" : "fill-line"}
                />
                {point.count > 0 && (
                  <text
                    x={centerX}
                    y={y - 6}
                    textAnchor="middle"
                    className="fill-navy-900 text-[11px] font-semibold"
                  >
                    {point.count}
                  </text>
                )}
                <text
                  x={centerX}
                  y={padTop + chartHeight + 20}
                  textAnchor="middle"
                  className="fill-slate text-[11px]"
                >
                  {point.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <ul className="divide-y divide-line text-xs">
        {data.map((point) => (
          <li key={point.monthKey} className="flex items-center justify-between gap-2 py-2">
            <span className="text-slate">{point.fullLabel}</span>
            <span className="font-medium text-navy-900 tabular-nums">{point.count} lead</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
