import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { orderStatusBadgeClasses, orderStatusLabels } from "@/lib/labels";
import { isStaffRole, roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { requireUser } from "@/server/auth/session";
import { getClientDashboardSummary } from "@/server/services/client-order.service";

export const metadata: Metadata = { title: "Akun Saya" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Makassar",
});

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="text-slate">Memuat…</p>}>
      <AccountContent />
    </Suspense>
  );
}

async function AccountContent() {
  const user = await requireUser("/akun");
  const isStaff = isStaffRole(user.role);
  const summary = isStaff ? null : await getClientDashboardSummary();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="heading-section text-3xl text-navy-900">Halo, {user.name}</h1>
          <p className="mt-1 text-slate">
            {user.email} · {roleLabels[user.role]}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {isStaff ? (
            <Button asChild size="cta">
              <Link href="/admin">Buka Dashboard</Link>
            </Button>
          ) : (
            <Button asChild size="cta">
              <Link href="/akun/order/baru">
                <Plus aria-hidden /> Ajukan Order Baru
              </Link>
            </Button>
          )}
          <Button asChild size="cta" variant="outline">
            <Link href="/akun/keamanan">Keamanan Akun</Link>
          </Button>
        </div>
      </div>

      {summary?.isClient && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
              label="Draf"
              count={summary.counts.draft}
              href="/akun/order?status=draft"
            />
            <SummaryCard
              label="Perlu Perbaikan"
              count={summary.counts.revision}
              href="/akun/order?status=revision"
              highlight={summary.counts.revision > 0}
            />
            <SummaryCard
              label="Sedang Diproses"
              count={summary.counts.active}
              href="/akun/order?status=active"
            />
            <SummaryCard
              label="Selesai"
              count={summary.counts.completed}
              href="/akun/order?status=completed"
            />
          </div>

          <section aria-labelledby="recent-orders-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 id="recent-orders-heading" className="text-lg font-medium text-navy-900">
                Order Terbaru
              </h2>
              <Link
                href="/akun/order"
                className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline"
              >
                Lihat Semua <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>

            {summary.recent.length === 0 ? (
              <div className="rounded-lg border border-line bg-white p-6 text-sm text-slate">
                Anda belum memiliki order layanan. Klik &ldquo;Ajukan Order Baru&rdquo; untuk
                memulai pengajuan.
              </div>
            ) : (
              <ul className="divide-y divide-line rounded-lg border border-line bg-white">
                {summary.recent.map((order) => (
                  <li
                    key={order.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-navy-900">
                          {order.code}
                        </span>
                        <span
                          className={cn(
                            "rounded px-2 py-0.5 text-xs font-medium",
                            orderStatusBadgeClasses[order.status],
                          )}
                        >
                          {orderStatusLabels[order.status]}
                        </span>
                      </div>
                      <p className="mt-1 font-medium text-charcoal">{order.packageNameSnapshot}</p>
                      <p className="text-xs text-slate">
                        {order.package.category.name} · {dateFormat.format(order.updatedAt)}
                      </p>
                    </div>
                    <Button asChild size="sm" variant="outline-navy">
                      <Link
                        href={
                          order.status === "DRAFT"
                            ? `/akun/order/baru?draf=${encodeURIComponent(order.id)}`
                            : `/akun/order/${encodeURIComponent(order.code)}`
                        }
                      >
                        {order.status === "DRAFT"
                          ? "Lanjutkan"
                          : order.status === "COMPLETED"
                            ? "Unduh Hasil"
                            : "Detail"}
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  count,
  href,
  highlight = false,
}: {
  label: string;
  count: number;
  href: string;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "block rounded-lg border bg-white p-5 transition-colors hover:border-navy-700",
        highlight ? "border-warning/60 bg-warning-soft/40" : "border-line",
      )}
    >
      <p className="text-xs font-medium text-slate">{label}</p>
      <p className="mt-2 font-heading text-3xl text-navy-900">{count}</p>
    </Link>
  );
}
