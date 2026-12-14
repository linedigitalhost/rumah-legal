import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { OrderStatus } from "@/generated/prisma/enums";
import { orderStatusBadgeClasses, orderStatusLabels } from "@/lib/labels";
import { packagePriceLabel } from "@/lib/money";
import { ORDER_STATUSES } from "@/lib/order-status";
import { roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { requireRole } from "@/server/auth/session";
import { listAdminOrders, ORDER_VIEWERS } from "@/server/services/order-admin.service";

export const metadata: Metadata = { title: "Kelola Order" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

type Props = PageProps<"/admin/order">;

export default function AdminOrdersPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-slate">Memuat daftar order…</p>}>
      <AdminOrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminOrdersContent({ searchParams }: Pick<Props, "searchParams">) {
  await requireRole(ORDER_VIEWERS, "/admin/order");
  const { status, q, assignee, page } = await searchParams;

  const statusVal =
    typeof status === "string" && (ORDER_STATUSES as readonly string[]).includes(status)
      ? (status as OrderStatus)
      : null;
  const query = typeof q === "string" ? q.trim() : "";
  const assigneeVal = typeof assignee === "string" ? assignee.trim() : "";
  const pageNum = Math.max(1, Number.parseInt(typeof page === "string" ? page : "1", 10) || 1);

  const data = await listAdminOrders({
    status: statusVal,
    q: query,
    assignee: assigneeVal,
    page: pageNum,
  });

  function buildUrl(overrides: Record<string, string | null | undefined>) {
    const params = new URLSearchParams();
    const s = "status" in overrides ? overrides.status : statusVal;
    const sq = "q" in overrides ? overrides.q : query;
    const sa = "assignee" in overrides ? overrides.assignee : assigneeVal;
    const sp = "page" in overrides ? overrides.page : null;
    if (s) params.set("status", s);
    if (sq) params.set("q", sq);
    if (sa) params.set("assignee", sa);
    if (sp && sp !== "1") params.set("page", sp);
    const qs = params.toString();
    return `/admin/order${qs ? `?${qs}` : ""}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="heading-section text-3xl text-navy-900">Manajemen Order</h1>
          <p className="mt-1 text-sm text-slate">
            {data.actor.role === "STAFF"
              ? "Menampilkan order layanan yang ditugaskan kepada Anda."
              : "Pantau seluruh pengajuan order klien, tugaskan staf, dan unggah dokumen hasil."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={buildUrl({ status: null, page: "1" })}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
            !statusVal
              ? "border-navy-900 bg-navy-900 text-ivory"
              : "border-line bg-white text-charcoal hover:border-navy-700",
          )}
        >
          <span>Semua</span>
          <span
            className={cn(
              "rounded px-1.5 py-0.5 text-[0.7rem]",
              !statusVal ? "bg-gold-500 text-navy-900" : "bg-ivory text-slate",
            )}
          >
            {data.allCount}
          </span>
        </Link>

        {ORDER_STATUSES.map((st) => {
          const active = statusVal === st;
          const count = data.statusCounts[st] ?? 0;
          return (
            <Link
              key={st}
              href={buildUrl({ status: st, page: "1" })}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                active
                  ? "border-navy-900 bg-navy-900 text-ivory"
                  : "border-line bg-white text-charcoal hover:border-navy-700",
              )}
            >
              <span>{orderStatusLabels[st]}</span>
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-[0.7rem]",
                  active ? "bg-gold-500 text-navy-900" : "bg-ivory text-slate",
                )}
              >
                {count}
              </span>
            </Link>
          );
        })}
      </div>

      <form action="/admin/order" method="get" className="flex flex-wrap gap-3">
        {statusVal && <input type="hidden" name="status" value={statusVal} />}
        <div className="relative min-w-[14rem] flex-1">
          <label htmlFor="admin-order-q" className="sr-only">
            Cari kode order, klien, atau layanan
          </label>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate"
          />
          <input
            id="admin-order-q"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Cari kode (RLI-...), nama klien, email, atau layanan…"
            className="block w-full rounded-md border border-line bg-white py-2.5 pr-3.5 pl-9 text-sm text-charcoal placeholder:text-slate focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none"
          />
        </div>

        {data.actor.role !== "STAFF" && (
          <div>
            <label htmlFor="admin-order-assignee" className="sr-only">
              Filter penanggung jawab
            </label>
            <select
              id="admin-order-assignee"
              name="assignee"
              defaultValue={assigneeVal}
              className="rounded-md border border-line bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none"
            >
              <option value="">Semua penanggung jawab</option>
              <option value="unassigned">Belum ditugaskan</option>
              {data.assignees.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({roleLabels[u.role]})
                </option>
              ))}
            </select>
          </div>
        )}

        <Button type="submit" size="cta" variant="outline-navy">
          Filter
        </Button>
      </form>

      {data.orders.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-8 text-center text-sm text-slate">
          Tidak ada order yang sesuai filter saat ini.
        </div>
      ) : (
        <>
          <ul className="space-y-3 lg:hidden">
            {data.orders.map((order) => {
              const price = packagePriceLabel(order.priceSnapshot);
              return (
                <li key={order.id} className="space-y-3 rounded-lg border border-line bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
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
                  <div>
                    <p className="font-medium text-charcoal">{order.packageNameSnapshot}</p>
                    <p className="text-xs text-slate">
                      {order.client.name} · {order.package.category.name} · {price.value}
                    </p>
                    <p className="mt-1 text-xs text-slate">
                      PJ: {order.assignee ? order.assignee.name : "Belum ditugaskan"} ·{" "}
                      {dateFormat.format(order.updatedAt)} WITA
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline-navy" className="w-full">
                    <Link href={`/admin/order/${order.id}`}>Kelola Order</Link>
                  </Button>
                </li>
              );
            })}
          </ul>

          <div className="hidden overflow-hidden rounded-lg border border-line bg-white lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-ivory/70 text-xs text-slate uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Kode</th>
                  <th className="px-4 py-3 font-medium">Layanan</th>
                  <th className="px-4 py-3 font-medium">Klien</th>
                  <th className="px-4 py-3 font-medium">Penanggung Jawab</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Diperbarui</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.orders.map((order) => (
                  <tr key={order.id} className="hover:bg-ivory/40">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-navy-900">
                      {order.code}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-charcoal">{order.packageNameSnapshot}</p>
                      <p className="text-xs text-slate">{order.package.category.name}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-charcoal">{order.client.name}</p>
                      <p className="text-xs text-slate">{order.client.email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-charcoal">
                      {order.assignee ? (
                        order.assignee.name
                      ) : (
                        <span className="text-slate">Belum ditugaskan</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={cn(
                          "rounded px-2 py-0.5 text-xs font-medium",
                          orderStatusBadgeClasses[order.status],
                        )}
                      >
                        {orderStatusLabels[order.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate">
                      {dateFormat.format(order.updatedAt)} WITA
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button asChild size="sm" variant="outline-navy">
                        <Link href={`/admin/order/${order.id}`}>Detail</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-slate">
              <span>
                Halaman {data.page} dari {data.totalPages} ({data.total} order)
              </span>
              <div className="flex gap-2">
                {data.page > 1 && (
                  <Button asChild size="sm" variant="outline">
                    <Link href={buildUrl({ page: String(data.page - 1) })}>Sebelumnya</Link>
                  </Button>
                )}
                {data.page < data.totalPages && (
                  <Button asChild size="sm" variant="outline">
                    <Link href={buildUrl({ page: String(data.page + 1) })}>Berikutnya</Link>
                  </Button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
