"use client";

import { CheckCircle2, FileCheck2, FileWarning, XCircle } from "lucide-react";
import { useState, useTransition } from "react";

import {
  markInvoicePaidAction,
  rejectInvoiceProofAction,
} from "@/app/(admin)/admin/order/invoice-actions";
import {
  FieldShell,
  fieldInputClass,
  ServiceNotice,
} from "@/components/admin/services/service-fields";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import type { InvoiceStatus } from "@/generated/prisma/client";
import { BANK_ACCOUNT_LIMITS } from "@/lib/validation/payment";
import { idleServiceForm } from "@/lib/validation/service";

export function PaymentVerificationControls({
  invoiceId,
  status,
  proofFileId,
  proofRejectionNote,
  canManage,
}: {
  invoiceId: string;
  status: InvoiceStatus;
  proofFileId: string | null;
  proofRejectionNote: string | null;
  canManage: boolean;
}) {
  const [paidPending, startPaid] = useTransition();
  const [paidError, setPaidError] = useState<string | null>(null);
  const [showReject, setShowReject] = useState(false);

  const [rejectState, rejectAction, onRejectSubmit, rejectPending] = usePreservedActionState(
    rejectInvoiceProofAction.bind(null, invoiceId),
    idleServiceForm,
  );

  function handleMarkPaid() {
    setPaidError(null);
    startPaid(async () => {
      const res = await markInvoicePaidAction(invoiceId);
      if (!res.ok) setPaidError(res.message ?? "Gagal menandai invoice lunas.");
    });
  }

  const err = rejectState.errors ?? {};
  const v = rejectState.values ?? {};

  return (
    <div className="space-y-3">
      {proofFileId && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gold-300 bg-ivory p-3 text-xs">
          <div className="flex items-center gap-2 text-navy-900">
            <FileCheck2 aria-hidden className="size-4 shrink-0 text-gold-700" />
            <span>
              Bukti transfer dari klien tersedia
              {status === "ISSUED" ? " dan menunggu verifikasi." : "."}
            </span>
          </div>
          <Button asChild size="sm" variant="outline-navy">
            <a href={`/api/files/${proofFileId}`}>Lihat Bukti Transfer</a>
          </Button>
        </div>
      )}

      {proofRejectionNote && status === "ISSUED" && !proofFileId && (
        <div className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning-soft p-3 text-xs text-warning-text">
          <FileWarning aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
          <span>Bukti sebelumnya ditolak: {proofRejectionNote}</span>
        </div>
      )}

      {paidError && (
        <p role="alert" className="text-xs text-danger">
          {paidError}
        </p>
      )}

      <ServiceNotice state={rejectState} />

      {canManage && status === "ISSUED" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={paidPending}
              onClick={handleMarkPaid}
              className="bg-success text-white hover:bg-success/90"
            >
              <CheckCircle2 aria-hidden className="size-3.5" />
              Tandai Lunas
            </Button>

            {proofFileId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowReject((prev) => !prev)}
                className="border-danger/40 text-danger hover:bg-danger-soft"
              >
                <XCircle aria-hidden className="size-3.5" />
                {showReject ? "Tutup Form Penolakan" : "Tolak Bukti"}
              </Button>
            )}
          </div>

          {showReject && proofFileId && (
            <form
              key={rejectState.savedAt ?? "reject-proof"}
              action={rejectAction}
              onSubmit={onRejectSubmit}
              noValidate
              className="space-y-3 rounded-md border border-danger/30 bg-danger-soft/40 p-3.5"
            >
              <FieldShell
                id={`reject-reason-${invoiceId}`}
                label="Alasan Penolakan Bukti"
                required
                hint="Alasan ini dikirim ke email klien dan ditampilkan di portal order."
                error={err.reason}
              >
                <textarea
                  id={`reject-reason-${invoiceId}`}
                  name="reason"
                  rows={2}
                  required
                  maxLength={BANK_ACCOUNT_LIMITS.rejectionReasonMax}
                  defaultValue={v.reason ?? ""}
                  placeholder="Misal: Nominal transfer tidak sesuai tagihan atau foto buram."
                  aria-invalid={Boolean(err.reason)}
                  className={fieldInputClass}
                />
              </FieldShell>

              <div className="flex justify-end">
                <Button type="submit" variant="destructive" size="sm" disabled={rejectPending}>
                  Kirim Penolakan Bukti
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
