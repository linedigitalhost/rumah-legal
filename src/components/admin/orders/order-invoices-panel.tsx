"use client";

import { Ban, Download, ReceiptText, Send } from "lucide-react";
import { useState, useTransition } from "react";

import {
  createInvoiceAction,
  reconcileDuitkuPaymentAction,
  transitionInvoiceAction,
  updateDraftInvoiceAction,
} from "@/app/(admin)/admin/order/invoice-actions";
import { PaymentVerificationControls } from "@/components/admin/payments/payment-verification-controls";
import {
  FieldShell,
  fieldInputClass,
  SaveButton,
  ServiceNotice,
} from "@/components/admin/services/service-fields";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import type { InvoiceStatus, PaymentMethod } from "@/generated/prisma/client";
import { toWitaDateInput } from "@/lib/invoice";
import { invoiceStatusBadgeClasses, invoiceStatusLabels, paymentMethodLabels } from "@/lib/labels";
import { formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";
import { INVOICE_LIMITS } from "@/lib/validation/invoice";
import { idleServiceForm } from "@/lib/validation/service";

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

export type AdminOrderInvoiceRow = {
  id: string;
  number: string;
  amount: number;
  description: string | null;
  status: InvoiceStatus;
  method: PaymentMethod | null;
  dueDate: Date | null;
  issuedAt: Date | null;
  paidAt: Date | null;
  gatewayRef: string | null;
  proofFileId: string | null;
  proofRejectionNote: string | null;
  createdAt: Date;
};

export function OrderInvoicesPanel({
  orderId,
  orderStatus,
  priceSnapshot,
  defaultDueDateYmd,
  canManage,
  canDownloadPdf,
  invoices,
}: {
  orderId: string;
  orderStatus: string;
  priceSnapshot: number;
  defaultDueDateYmd: string;
  canManage: boolean;
  canDownloadPdf: boolean;
  invoices: AdminOrderInvoiceRow[];
}) {
  return (
    <section
      aria-labelledby="admin-invoices-heading"
      className="space-y-5 rounded-lg border border-line bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ReceiptText aria-hidden className="size-5 text-gold-700" />
          <h2 id="admin-invoices-heading" className="text-lg font-medium text-navy-900">
            Tagihan & Invoice
          </h2>
        </div>
        <span className="text-xs text-slate">Tanpa PPN (status PKP belum aktif)</span>
      </div>

      {invoices.length === 0 ? (
        <p className="text-sm text-slate">Belum ada invoice yang dibuat untuk order ini.</p>
      ) : (
        <div className="space-y-4">
          {invoices.map((inv) => (
            <InvoiceItemCard
              key={inv.id}
              invoice={inv}
              canManage={canManage}
              canDownloadPdf={canDownloadPdf}
            />
          ))}
        </div>
      )}

      {canManage && orderStatus !== "CANCELLED" && (
        <CreateInvoiceForm
          orderId={orderId}
          initialAmount={priceSnapshot > 0 ? String(priceSnapshot) : ""}
          defaultDueDateYmd={defaultDueDateYmd}
        />
      )}
    </section>
  );
}

function CreateInvoiceForm({
  orderId,
  initialAmount,
  defaultDueDateYmd,
}: {
  orderId: string;
  initialAmount: string;
  defaultDueDateYmd: string;
}) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    createInvoiceAction.bind(null, orderId),
    idleServiceForm,
  );
  const err = state.errors ?? {};
  const v = state.values ?? {};

  return (
    <form
      key={state.savedAt ?? "create-invoice"}
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-4 rounded-lg border border-dashed border-line bg-ivory/40 p-5"
    >
      <div>
        <h3 className="text-sm font-semibold text-navy-900">Buat Invoice Baru</h3>
        <p className="mt-1 text-xs text-slate">
          Nominal awal terisi dari perkiraan harga paket; dapat disesuaikan sebelum diterbitkan.
        </p>
      </div>

      <ServiceNotice state={state} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FieldShell id="inv-amount" label="Nominal (Rp)" required error={err.amount}>
          <input
            id="inv-amount"
            name="amount"
            type="text"
            inputMode="numeric"
            required
            defaultValue={v.amount ?? initialAmount}
            placeholder="Misal: 3500000"
            aria-invalid={Boolean(err.amount)}
            className={`${fieldInputClass} tabular-nums`}
          />
        </FieldShell>

        <FieldShell
          id="inv-due"
          label="Jatuh Tempo (WITA)"
          hint="Bawaan: 7 hari dari sekarang."
          error={err.dueDate}
        >
          <input
            id="inv-due"
            name="dueDate"
            type="date"
            defaultValue={v.dueDate ?? defaultDueDateYmd}
            aria-invalid={Boolean(err.dueDate)}
            className={fieldInputClass}
          />
        </FieldShell>
      </div>

      <FieldShell id="inv-desc" label="Keterangan Tagihan (Opsional)" error={err.description}>
        <input
          id="inv-desc"
          name="description"
          type="text"
          maxLength={INVOICE_LIMITS.descriptionMax}
          defaultValue={v.description ?? ""}
          placeholder="Misal: Tahap I pendirian PT dan penerbitan NIB"
          className={fieldInputClass}
        />
      </FieldShell>

      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          type="submit"
          name="intent"
          value="draft"
          variant="outline-navy"
          size="sm"
          disabled={pending}
        >
          Simpan Draf
        </Button>
        <Button type="submit" name="intent" value="issue" size="sm" disabled={pending}>
          <Send aria-hidden className="size-3.5" />
          Buat & Terbitkan
        </Button>
      </div>
    </form>
  );
}

function InvoiceItemCard({
  invoice,
  canManage,
  canDownloadPdf,
}: {
  invoice: AdminOrderInvoiceRow;
  canManage: boolean;
  canDownloadPdf: boolean;
}) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    updateDraftInvoiceAction.bind(null, invoice.id),
    idleServiceForm,
  );
  const [transitionPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  const [gatewayStatus, setGatewayStatus] = useState(idleServiceForm);

  const err = state.errors ?? {};
  const v = state.values ?? {};

  function runTransition(to: "ISSUED" | "VOID") {
    setActionError(null);
    startTransition(async () => {
      const res = await transitionInvoiceAction(invoice.id, to);
      if (!res.ok) setActionError(res.message ?? "Gagal mengubah status invoice.");
    });
  }

  return (
    <div className="space-y-3 rounded-lg border border-line bg-ivory/30 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold text-navy-900">{invoice.number}</span>
            <span
              className={cn(
                "rounded px-2 py-0.5 text-xs font-medium",
                invoiceStatusBadgeClasses[invoice.status],
              )}
            >
              {invoiceStatusLabels[invoice.status]}
            </span>
            {invoice.method && (
              <span className="rounded border border-line bg-white px-2 py-0.5 text-xs text-slate">
                {paymentMethodLabels[invoice.method]}
              </span>
            )}
          </div>
          <p className="mt-1 text-base font-semibold text-gold-700 tabular-nums">
            {formatRupiah(invoice.amount)}
          </p>
          <p className="mt-0.5 text-xs text-slate">
            {invoice.issuedAt ? `Terbit ${dateFormat.format(invoice.issuedAt)} WITA · ` : "Draf · "}
            Jatuh tempo {invoice.dueDate ? `${dateFormat.format(invoice.dueDate)} WITA` : "—"}
            {invoice.paidAt ? ` · Lunas ${dateFormat.format(invoice.paidAt)} WITA` : ""}
          </p>
          {invoice.description && (
            <p className="mt-1 text-xs text-charcoal">{invoice.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canDownloadPdf && (
            <Button asChild variant="outline-navy" size="sm">
              <a href={`/api/invoices/${invoice.id}/pdf`}>
                <Download aria-hidden className="size-3.5" />
                {invoice.status === "PAID" ? "Kwitansi PDF" : "Unduh PDF"}
              </a>
            </Button>
          )}
          {canManage && invoice.status === "ISSUED" && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={transitionPending}
              onClick={() => runTransition("VOID")}
            >
              <Ban aria-hidden className="size-3.5" />
              Batalkan (Void)
            </Button>
          )}
        </div>
      </div>

      {actionError && (
        <p role="alert" className="text-xs text-danger">
          {actionError}
        </p>
      )}

      {invoice.status !== "DRAFT" && (
        <PaymentVerificationControls
          invoiceId={invoice.id}
          status={invoice.status}
          proofFileId={invoice.proofFileId}
          proofRejectionNote={invoice.proofRejectionNote}
          canManage={canManage}
        />
      )}

      {canManage && invoice.gatewayRef && (
        <div className="space-y-2 border-t border-line pt-3">
          <button
            type="button"
            className="rounded border border-line px-3 py-2 text-sm font-medium text-navy-900"
            disabled={transitionPending}
            onClick={() =>
              startTransition(async () => {
                setGatewayStatus(await reconcileDuitkuPaymentAction(invoice.id));
              })
            }
          >
            Cek status Duitku
          </button>
          <ServiceNotice state={gatewayStatus} />
        </div>
      )}

      {canManage && invoice.status === "DRAFT" && (
        <form
          action={action}
          onSubmit={onSubmit}
          noValidate
          className="space-y-3 border-t border-line pt-3"
        >
          <ServiceNotice state={state} />

          <div className="grid gap-3 sm:grid-cols-2">
            <FieldShell id={`amt-${invoice.id}`} label="Nominal (Rp)" required error={err.amount}>
              <input
                id={`amt-${invoice.id}`}
                name="amount"
                type="text"
                inputMode="numeric"
                required
                defaultValue={v.amount ?? String(invoice.amount)}
                className={`${fieldInputClass} tabular-nums`}
              />
            </FieldShell>

            <FieldShell id={`due-${invoice.id}`} label="Jatuh Tempo (WITA)" error={err.dueDate}>
              <input
                id={`due-${invoice.id}`}
                name="dueDate"
                type="date"
                defaultValue={
                  v.dueDate ?? (invoice.dueDate ? toWitaDateInput(invoice.dueDate) : "")
                }
                className={fieldInputClass}
              />
            </FieldShell>
          </div>

          <FieldShell id={`desc-${invoice.id}`} label="Keterangan" error={err.description}>
            <input
              id={`desc-${invoice.id}`}
              name="description"
              type="text"
              maxLength={INVOICE_LIMITS.descriptionMax}
              defaultValue={v.description ?? invoice.description ?? ""}
              className={fieldInputClass}
            />
          </FieldShell>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={transitionPending}
              onClick={() => runTransition("VOID")}
            >
              <Ban aria-hidden className="size-3.5" />
              Batalkan Draf
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <SaveButton pending={pending} variant="outline-navy">
                Simpan Draf
              </SaveButton>
              <Button type="submit" name="intent" value="issue" size="sm" disabled={pending}>
                <Send aria-hidden className="size-3.5" />
                Terbitkan Invoice
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
