"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  FileCheck2,
  FileWarning,
  Loader2,
  ReceiptText,
  Upload,
} from "lucide-react";
import { useState, useTransition } from "react";

import {
  initiateOnlinePaymentAction,
  uploadPaymentProofAction,
} from "@/app/(client)/akun/order/invoice-actions";
import { ServiceNotice } from "@/components/admin/services/service-fields";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { FileSizeInput } from "@/components/shared/file-size-input";
import { Button } from "@/components/ui/button";
import type { InvoiceStatus, PaymentMethod } from "@/generated/prisma/client";
import { UPLOAD_HARD_LIMIT_MB } from "@/lib/files";
import { invoiceStatusBadgeClasses, invoiceStatusLabels, paymentMethodLabels } from "@/lib/labels";
import { formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { BankAccountItem } from "@/lib/validation/payment";
import { idleServiceForm } from "@/lib/validation/service";
import type { MidtransPublicConfig } from "@/server/services/midtrans-config";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: () => void;
          onPending?: () => void;
          onError?: () => void;
          onClose?: () => void;
        },
      ) => void;
    };
  }
}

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
  proofFileId: string | null;
  proofRejectionNote: string | null;
};

export function ClientInvoicesPanel({
  invoices,
  bankAccounts,
  midtransConfig = { enabled: false, clientKey: null, snapJsUrl: "", isProduction: false },
}: {
  invoices: ClientOrderInvoiceRow[];
  bankAccounts: BankAccountItem[];
  midtransConfig?: MidtransPublicConfig;
}) {
  if (invoices.length === 0) return null;

  const hasIssued = invoices.some((inv) => inv.status === "ISSUED");

  return (
    <section
      aria-labelledby="client-invoices-heading"
      className="space-y-5 rounded-lg border border-line bg-white p-6"
    >
      {midtransConfig.enabled && midtransConfig.clientKey && hasIssued && (
        <Script
          src={midtransConfig.snapJsUrl}
          data-client-key={midtransConfig.clientKey}
          strategy="lazyOnload"
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ReceiptText aria-hidden className="size-5 text-gold-700" />
          <h2 id="client-invoices-heading" className="text-lg font-medium text-navy-900">
            Tagihan &amp; Invoice
          </h2>
        </div>
        <span className="text-xs text-slate">Nominal bersih (tanpa PPN)</span>
      </div>

      {hasIssued && <BankTransferInstructions bankAccounts={bankAccounts} />}

      <ul className="divide-y divide-line">
        {invoices.map((inv) => (
          <li key={inv.id} className="space-y-4 py-4 first:pt-0 last:pb-0">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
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
            </div>

            {inv.status === "PAID" && (
              <div className="flex items-center gap-2 rounded-md border border-success/30 bg-success-soft px-3.5 py-2.5 text-xs text-success-text">
                <CheckCircle2 aria-hidden className="size-4 shrink-0 text-success" />
                <span>Pembayaran untuk invoice ini telah diverifikasi lunas.</span>
              </div>
            )}

            {inv.status === "ISSUED" && (
              <div className="space-y-3">
                {midtransConfig.enabled && (
                  <MidtransPaySection invoiceId={inv.id} invoiceNumber={inv.number} />
                )}
                <ClientManualProofSection
                  invoiceId={inv.id}
                  invoiceNumber={inv.number}
                  proofFileId={inv.proofFileId}
                  proofRejectionNote={inv.proofRejectionNote}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function BankTransferInstructions({ bankAccounts }: { bankAccounts: BankAccountItem[] }) {
  return (
    <div className="space-y-3 rounded-lg border border-gold-300/80 bg-ivory/60 p-4">
      <div className="flex items-center gap-2">
        <Building2 aria-hidden className="size-4 shrink-0 text-gold-700" />
        <h3 className="text-sm font-semibold text-navy-900">Rekening Transfer Resmi</h3>
      </div>

      {bankAccounts.length === 0 ? (
        <p className="text-xs leading-relaxed text-slate">
          Informasi rekening tujuan transfer sedang diperbarui oleh tim kami. Silakan{" "}
          <Link href="/kontak" className="font-medium text-navy-700 underline">
            hubungi admin
          </Link>{" "}
          untuk konfirmasi nomor rekening tujuan sebelum melakukan transfer.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {bankAccounts.map((acc) => (
            <div key={acc.id} className="rounded-md border border-line bg-white p-3 text-xs">
              <p className="font-semibold text-navy-900">{acc.bankName}</p>
              <p className="mt-1 font-mono text-sm font-semibold text-charcoal tabular-nums">
                {acc.accountNumber}
              </p>
              <p className="mt-0.5 text-slate">
                a.n. {acc.accountHolder}
                {acc.branch ? ` · ${acc.branch}` : ""}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ClientManualProofSection({
  invoiceId,
  invoiceNumber,
  proofFileId,
  proofRejectionNote,
}: {
  invoiceId: string;
  invoiceNumber: string;
  proofFileId: string | null;
  proofRejectionNote: string | null;
}) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    uploadPaymentProofAction.bind(null, invoiceId),
    idleServiceForm,
  );
  const fileError = state.errors?.file;

  return (
    <div className="space-y-3 rounded-md border border-line bg-ivory/40 p-4">
      {proofRejectionNote && !proofFileId && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-danger/30 bg-danger-soft p-3 text-xs text-danger"
        >
          <FileWarning aria-hidden className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-semibold">Bukti transfer sebelumnya ditolak</p>
            <p className="mt-0.5">{proofRejectionNote}</p>
          </div>
        </div>
      )}

      {proofFileId && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gold-300 bg-white px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-navy-900">
            <FileCheck2 aria-hidden className="size-4 shrink-0 text-gold-700" />
            <span>Bukti transfer telah diterima dan menunggu verifikasi admin.</span>
          </div>
          <Button asChild size="sm" variant="outline">
            <a href={`/api/files/${proofFileId}`}>Lihat Bukti</a>
          </Button>
        </div>
      )}

      <ServiceNotice state={state} />

      <form
        key={state.savedAt ?? `proof-form-${invoiceId}`}
        action={action}
        onSubmit={onSubmit}
        noValidate
        className="space-y-3"
      >
        <div>
          <label htmlFor={`proof-${invoiceId}`} className="block text-xs font-medium text-navy-900">
            {proofFileId
              ? `Ganti Bukti Transfer ${invoiceNumber}`
              : `Unggah Bukti Transfer ${invoiceNumber}`}
          </label>
          <p className="mt-0.5 text-xs text-slate">
            Format PDF, JPG, PNG, atau DOCX, maksimal {UPLOAD_HARD_LIMIT_MB} MB. Cantumkan nomor
            invoice pada berita transfer bila memungkinkan.
          </p>
          <FileSizeInput
            id={`proof-${invoiceId}`}
            name="file"
            required
            accept=".pdf,.jpg,.jpeg,.png,.docx,application/pdf,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            aria-invalid={Boolean(fileError)}
            className="mt-2 block w-full text-xs text-charcoal file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-navy-900 hover:file:bg-ivory"
          />
          {fileError && <p className="mt-1 text-xs text-danger">{fileError}</p>}
        </div>

        <Button type="submit" size="sm" disabled={pending}>
          {pending ? (
            <Loader2 aria-hidden className="size-3.5 animate-spin" />
          ) : (
            <Upload aria-hidden className="size-3.5" />
          )}
          {proofFileId ? "Unggah Ulang Bukti" : "Kirim Bukti Transfer"}
        </Button>
      </form>
    </div>
  );
}

function MidtransPaySection({
  invoiceId,
  invoiceNumber,
}: {
  invoiceId: string;
  invoiceNumber: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  function handlePayOnline() {
    setNotice(null);
    startTransition(async () => {
      const res = await initiateOnlinePaymentAction(invoiceId);
      if (!res.ok || !res.token) {
        setNotice({
          kind: "error",
          text: res.message ?? "Gagal menyiapkan sesi pembayaran online.",
        });
        return;
      }

      if (typeof window !== "undefined" && window.snap) {
        window.snap.pay(res.token, {
          onSuccess: () => {
            setNotice({
              kind: "info",
              text: `Transaksi ${invoiceNumber} telah dikirim. Status Lunas akan diperbarui otomatis setelah konfirmasi sistem pembayaran diterima.`,
            });
            router.refresh();
          },
          onPending: () => {
            setNotice({
              kind: "info",
              text: `Instruksi pembayaran ${invoiceNumber} aktif. Selesaikan pembayaran sesuai petunjuk; sistem akan memverifikasi otomatis.`,
            });
          },
          onError: () => {
            setNotice({
              kind: "error",
              text: "Pembayaran online gagal diproses. Silakan coba lagi atau gunakan transfer bank.",
            });
          },
        });
      } else if (res.redirectUrl) {
        window.open(res.redirectUrl, "_blank", "noopener,noreferrer");
        setNotice({
          kind: "info",
          text: `Halaman pembayaran ${invoiceNumber} dibuka. Status lunas hanya diperbarui setelah konfirmasi server penyedia pembayaran.`,
        });
      }
    });
  }

  return (
    <div className="space-y-2 rounded-md border border-navy-700/20 bg-ivory/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-navy-900">Pembayaran Online (Midtrans)</p>
          <p className="mt-0.5 text-xs text-slate">
            Virtual Account / QRIS / kartu melalui gateway Midtrans. Status terverifikasi otomatis.
          </p>
        </div>

        <Button type="button" size="sm" disabled={pending} onClick={handlePayOnline}>
          {pending ? (
            <Loader2 aria-hidden className="size-3.5 animate-spin" />
          ) : (
            <CreditCard aria-hidden className="size-3.5" />
          )}
          Bayar Online (Midtrans)
        </Button>
      </div>

      {notice && (
        <p
          role={notice.kind === "error" ? "alert" : "status"}
          className={cn("text-xs", notice.kind === "error" ? "text-danger" : "text-navy-900")}
        >
          {notice.text}
        </p>
      )}
    </div>
  );
}
