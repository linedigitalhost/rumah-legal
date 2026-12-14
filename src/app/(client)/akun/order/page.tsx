import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { orderStatusBadgeClasses, orderStatusLabels } from "@/lib/labels";
import { packagePriceLabel } from "@/lib/money";
import { isStaffRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { requireUser } from "@/server/auth/session";
import { type ClientOrderFilter, listClientOrders } from "@/server/services/client-order.service";

export const metadata: Metadata = { title: "Order Saya" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

const FILTER_TABS: { key: ClientOrderFilter; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "revision", label: "Perlu Perbaikan" },
  { key: "active", label: "Berjalan" },
  { key: "draft", label: "Draf" },
  { key: "completed", label: "Selesai" },
  { key: "closed", label: "Ditutup" },
];

type Props = PageProps<"/akun/order">;

export default function ClientOrdersPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-slate">Memuat daftar order…</p>}>
      <ClientOrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ClientOrdersContent({ searchParams }: Pick<Props, "searchParams">) {
  const user = await requireUser("/akun/order");
  if (isStaffRole(user.role)) {
    return (
      <div className="space-y-4 rounded-lg border border-line bg-white p-6 md:p-8">
        <h1 className="heading-section text-2xl text-navy-900">Portal Klien</h1>
        <p className="text-sm text-slate">
          Akun internal mengelola order melalui dashboard admin, bukan portal klien.
        </p>
        <Button asChild size="cta">
          <Link href="/admin">Buka Dashboard</Link>
        </Button>
      </div>
    );
  }

  const { status, q } = await searchParams;
  const rawFilter = typeof status === "string" ? status : "all";
  const filter: ClientOrderFilter = FILTER_TABS.some((t) => t.key === rawFilter)
    ? (rawFilter as ClientOrderFilter)
    : "all";
  const query = typeof q === "string" ? q.trim() : "";

  const data = await listClientOrders({ filter, q: query });
  if (!data.isClient) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="heading-section text-3xl text-navy-900">Order Saya</h1>
          <p className="mt-1 text-sm text-slate">
            Pantau status pengajuan, lengkapi perbaikan, atau unduh dokumen hasil layanan Anda.
          </p>
        </div>
        <Button asChild size="cta">
          <Link href="/akun/order/baru">
            <Plus aria-hidden /> Ajukan Order Baru
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => {
          const active = tab.key === filter;
          const count = data.counts[tab.key] ?? 0;
          const params = new URLSearchParams();
          if (tab.key !== "all") params.set("status", tab.key);
          if (query) params.set("q", query);
          const href = `/akun/order${params.toString() ? `?${params.toString()}` : ""}`;

          return (
            <Link
              key={tab.key}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                active
                  ? "border-navy-900 bg-navy-900 text-ivory"
                  : "border-line bg-white text-charcoal hover:border-navy-700",
              )}
            >
              <span>{tab.label}</span>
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

      <form action="/akun/order" method="get" className="flex flex-wrap gap-2">
        {filter !== "all" && <input type="hidden" name="status" value={filter} />}
        <label htmlFor="client-order-q" className="sr-only">
          Cari kode atau nama layanan
        </label>
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate"
          />
          <input
            id="client-order-q"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Cari kode order (RLI-...) atau nama layanan…"
            className="block w-full rounded-md border border-line bg-white py-2.5 pr-3.5 pl-9 text-sm text-charcoal placeholder:text-slate focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none"
          />
        </div>
        <Button type="submit" size="cta" variant="outline-navy">
          Cari
        </Button>
      </form>

      {data.orders.length === 0 ? (
        <div className="space-y-3 rounded-lg border border-line bg-white p-8 text-center">
          <p className="text-sm text-slate">
            {query
              ? `Tidak ada order yang cocok dengan "${query}".`
              : "Belum ada order pada kategori ini."}
          </p>
          <div className="flex justify-center gap-3">
            {query && (
              <Button asChild size="sm" variant="outline">
                <Link href="/akun/order">Reset Pencarian</Link>
              </Button>
            )}
            <Button asChild size="sm">
              <Link href="/akun/order/baru">Ajukan Order Pertama</Link>
            </Button>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-white">
          {data.orders.map((order) => {
            const price = packagePriceLabel(order.priceSnapshot);
            return (
              <li
                key={order.id}
                className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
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
                  <p className="font-medium text-charcoal">{order.packageNameSnapshot}</p>
                  <p className="text-xs text-slate">
                    {order.package.category.name} · {price.prefix ? `${price.prefix} ` : ""}
                    {price.value} · Diperbarui {dateFormat.format(order.updatedAt)} WITA
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  {order.status === "DRAFT" && (
                    <Button asChild size="sm">
                      <Link href={`/akun/order/baru?draf=${encodeURIComponent(order.id)}`}>
                        Lanjutkan Draf
                      </Link>
                    </Button>
                  )}
                  <Button asChild size="sm" variant="outline-navy">
                    <Link href={`/akun/order/${encodeURIComponent(order.code)}`}>
                      {order.status === "COMPLETED"
                        ? "Lihat & Unduh Hasil"
                        : order.status === "NEEDS_REVISION"
                          ? "Perbaiki Order"
                          : "Lihat Detail"}
                    </Link>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
