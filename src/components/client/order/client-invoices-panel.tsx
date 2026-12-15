import { Download, ReceiptText } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { InvoiceStatus, PaymentMethod } from "@/generated/prisma/client";
import { invoiceStatusBadgeClasses, invoiceStatusLabels, paymentMethodLabels } from "@/lib/labels";
import { formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

export type ClientOrderInvoiceRow = {
  id: string;
  number: string;
  amount: number;
  description: string | null;
  status: InvoiceStatus;
  method: PaymentMethod | null;
  dueDate: Date | null;
  issuedAt: Date | null;
  paidAt: Date | null;
};

export function ClientInvoicesPanel({ invoices }: { invoices: ClientOrderInvoiceRow[] }) {
  if (invoices.length === 0) return null;

  return (
    <section
      aria-labelledby="client-invoices-heading"
      className="space-y-4 rounded-lg border border-line bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ReceiptText aria-hidden className="size-5 text-gold-700" />
          <h2 id="client-invoices-heading" className="text-lg font-medium text-navy-900">
            Tagihan & Invoice
          </h2>
        </div>
        <span className="text-xs text-slate">Nominal bersih (tanpa PPN)</span>
      </div>

      <ul className="divide-y divide-line">
        {invoices.map((inv) => (
          <li
            key={inv.id}
            className="flex flex-col justify-between gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-semibold text-navy-900">{inv.number}</span>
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

              <p className="text-lg font-semibold text-gold-700 tabular-nums">
                {formatRupiah(inv.amount)}
              </p>

              <p className="text-xs text-slate">
                {inv.issuedAt ? `Terbit ${dateFormat.format(inv.issuedAt)} WITA · ` : ""}
                Jatuh tempo {inv.dueDate ? `${dateFormat.format(inv.dueDate)} WITA` : "—"}
                {inv.paidAt ? ` · Lunas ${dateFormat.format(inv.paidAt)} WITA` : ""}
              </p>

              {inv.description && <p className="text-xs text-charcoal">{inv.description}</p>}
            </div>

            <Button
              asChild
              variant="outline-navy"
              size="sm"
              className="shrink-0 self-start sm:self-center"
            >
              <a href={`/api/invoices/${inv.id}/pdf`}>
                <Download aria-hidden className="size-3.5" />
                {inv.status === "PAID" ? "Unduh Kwitansi PDF" : "Unduh Invoice PDF"}
              </a>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
