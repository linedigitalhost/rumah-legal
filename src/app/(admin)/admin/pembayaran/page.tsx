import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Download, Search } from "lucide-react";

import { BankAccountsManager } from "@/components/admin/payments/bank-accounts-manager";
import { PaymentVerificationControls } from "@/components/admin/payments/payment-verification-controls";
import { Button } from "@/components/ui/button";
import { invoiceStatusBadgeClasses, invoiceStatusLabels, paymentMethodLabels } from "@/lib/labels";
import { formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";
import { requireRole } from "@/server/auth/session";
import {
  BANK_MANAGERS,
  BANK_VIEWERS,
  listAdminBankAccounts,
} from "@/server/services/bank-account.service";
import {
  type AdminInvoiceFilter,
  INVOICE_MANAGERS,
  listAllInvoicesAdmin,
} from "@/server/services/invoice.service";

export const metadata: Metadata = { title: "Pembayaran & Rekening" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

const FILTER_TABS: { key: AdminInvoiceFilter; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "pending_proof", label: "Menunggu Verifikasi" },
  { key: "issued", label: "Terbit" },
  { key: "paid", label: "Lunas" },
  { key: "draft", label: "Draf" },
  { key: "void", label: "Dibatalkan" },
];

type Props = PageProps<"/admin/pembayaran">;

export default function AdminPembayaranPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-slate">Memuat data pembayaran…</p>}>
      <AdminPembayaranContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminPembayaranContent({ searchParams }: Pick<Props, "searchParams">) {
  const actor = await requireRole(BANK_VIEWERS, "/admin/pembayaran");
  const { filter, q, page } = await searchParams;

  const filterVal: AdminInvoiceFilter =
    typeof filter === "string" && FILTER_TABS.some((t) => t.key === filter)
      ? (filter as AdminInvoiceFilter)
      : "all";
  const query = typeof q === "string" ? q.trim() : "";
  const pageNum = Math.max(1, Number.parseInt(typeof page === "string" ? page : "1", 10) || 1);

  const [invoiceResult, bankAccounts] = await Promise.all([
    listAllInvoicesAdmin({ filter: filterVal, q: query, page: pageNum }),
    listAdminBankAccounts(),
  ]);

  const canManageInvoices = (INVOICE_MANAGERS as readonly string[]).includes(actor.role);
  const canManageBanks = (BANK_MANAGERS as readonly string[]).includes(actor.role);

  function buildHref(next: { filter?: AdminInvoiceFilter; q?: string; page?: number }) {
    const params = new URLSearchParams();
    const f = next.filter ?? filterVal;
    const search = next.q ?? query;
    const p = next.page ?? 1;
    if (f !== "all") params.set("filter", f);
    if (search) params.set("q", search);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/admin/pembayaran?${qs}` : "/admin/pembayaran";
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="heading-section text-2xl text-navy-900 sm:text-3xl">
          Pembayaran &amp; Rekening
        </h1>
        <p className="text-sm text-slate">
          Verifikasi bukti transfer klien, kelola pelunasan invoice, dan atur rekening tujuan
          transfer.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Bukti Menunggu Verifikasi"
          value={invoiceResult.counts.pendingProof}
          highlight={invoiceResult.counts.pendingProof > 0}
        />
        <SummaryCard label="Invoice Terbit (Belum Lunas)" value={invoiceResult.counts.issued} />
        <SummaryCard label="Invoice Lunas" value={invoiceResult.counts.paid} />
      </div>

      <section aria-labelledby="invoice-queue-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="invoice-queue-heading" className="text-lg font-medium text-navy-900">
            Daftar Tagihan Invoice
          </h2>

          <form action="/admin/pembayaran" method="get" className="flex w-full gap-2 sm:w-auto">
            {filterVal !== "all" && <input type="hidden" name="filter" value={filterVal} />}
            <div className="relative flex-1 sm:w-64">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate"
              />
              <input
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Cari invoice / order / klien…"
                aria-label="Cari invoice, kode order, atau nama klien"
                className="w-full rounded-md border border-line bg-white py-2 pr-3 pl-9 text-sm text-charcoal focus:border-gold-500 focus:outline-none"
              />
            </div>
            <Button type="submit" variant="outline-navy" size="sm">
              Cari
            </Button>
          </form>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <Link
              key={tab.key}
              href={buildHref({ filter: tab.key, page: 1 })}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                filterVal === tab.key
                  ? "border-navy-900 bg-navy-900 text-white"
                  : "border-line bg-white text-charcoal hover:bg-ivory",
              )}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        {invoiceResult.items.length === 0 ? (
          <div className="rounded-lg border border-line bg-white p-6 text-sm text-slate">
            Tidak ada invoice yang sesuai filter ini.
          </div>
        ) : (
          <div className="space-y-4">
            {invoiceResult.items.map((inv) => (
              <article
                key={inv.id}
                className="space-y-3 rounded-lg border border-line bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-navy-900">
                        {inv.number}
                      </span>
                      <span
                        className={cn(
                          "rounded px-2 py-0.5 text-xs font-medium",
                          invoiceStatusBadgeClasses[inv.status],
                        )}
                      >
                        {invoiceStatusLabels[inv.status]}
                      </span>
                      {inv.method && (
                        <span className="rounded border border-line bg-ivory/60 px-2 py-0.5 text-xs text-slate">
                          {paymentMethodLabels[inv.method]}
                        </span>
                      )}
                    </div>

                    <p className="text-base font-semibold text-gold-700 tabular-nums">
                      {formatRupiah(inv.amount)}
                    </p>

                    <p className="text-xs text-slate">
                      Order{" "}
                      <Link
                        href={`/admin/order/${inv.order.id}`}
                        className="font-mono font-medium text-navy-700 hover:underline"
                      >
                        {inv.order.code}
                      </Link>{" "}
                      ({inv.order.packageNameSnapshot}) · {inv.order.client.name}
                    </p>

                    <p className="text-xs text-slate">
                      {inv.issuedAt ? `Terbit ${dateFormat.format(inv.issuedAt)} WITA` : "Draf"}
                      {inv.dueDate ? ` · Jatuh tempo ${dateFormat.format(inv.dueDate)} WITA` : ""}
                      {inv.paidAt ? ` · Lunas ${dateFormat.format(inv.paidAt)} WITA` : ""}
                    </p>
                  </div>

                  {canManageInvoices && (
                    <Button asChild variant="outline-navy" size="sm">
                      <a href={`/api/invoices/${inv.id}/pdf`}>
                        <Download aria-hidden className="size-3.5" />
                        {inv.status === "PAID" ? "Kwitansi PDF" : "Unduh PDF"}
                      </a>
                    </Button>
                  )}
                </div>

                <PaymentVerificationControls
                  invoiceId={inv.id}
                  status={inv.status}
                  proofFileId={inv.proofFileId}
                  proofRejectionNote={inv.proofRejectionNote}
                  canManage={canManageInvoices}
                />
              </article>
            ))}
          </div>
        )}

        {invoiceResult.totalPages > 1 && (
          <nav
            aria-label="Navigasi halaman invoice"
            className="flex items-center justify-between pt-2 text-xs text-slate"
          >
            <span>
              Halaman {invoiceResult.page} dari {invoiceResult.totalPages} ({invoiceResult.total}{" "}
              invoice)
            </span>
            <div className="flex gap-2">
              {invoiceResult.page > 1 && (
                <Button asChild size="sm" variant="outline-navy">
                  <Link href={buildHref({ page: invoiceResult.page - 1 })}>Sebelumnya</Link>
                </Button>
              )}
              {invoiceResult.page < invoiceResult.totalPages && (
                <Button asChild size="sm" variant="outline-navy">
                  <Link href={buildHref({ page: invoiceResult.page + 1 })}>Berikutnya</Link>
                </Button>
              )}
            </div>
          </nav>
        )}
      </section>

      <BankAccountsManager accounts={bankAccounts} canManage={canManageBanks} />
    </div>
  );
}

function SummaryCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border p-4",
        highlight ? "border-gold-500 bg-ivory" : "border-line bg-white",
      )}
    >
      <p className="text-xs font-medium text-slate">{label}</p>
      <p className="mt-1 font-serif text-2xl font-semibold text-navy-900 tabular-nums">{value}</p>
    </div>
  );
}
