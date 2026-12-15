import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  Clock,
  Download,
  FileCheck2,
  FileText,
} from "lucide-react";

import { ClientInvoicesPanel } from "@/components/client/order/client-invoices-panel";
import { DynamicOrderForm } from "@/components/client/order/dynamic-order-form";
import { CancelOrderForm, ResubmitOrderForm } from "@/components/client/order/order-detail-actions";
import { RequirementUploaderList } from "@/components/client/order/requirement-uploader";
import { Button } from "@/components/ui/button";
import { orderStatusBadgeClasses, orderStatusLabels } from "@/lib/labels";
import { packagePriceLabel } from "@/lib/money";
import { isStaffRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { formatFileSize } from "@/lib/validation/order-form";
import { requireUser } from "@/server/auth/session";
import { listActiveBankAccounts } from "@/server/services/bank-account.service";
import { getClientOrderDetail } from "@/server/services/client-order.service";
import { listInvoicesForClientOrder } from "@/server/services/invoice.service";
import { getMidtransServerConfig } from "@/server/services/midtrans-config";

export const metadata: Metadata = { title: "Detail Order" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

type Props = PageProps<"/akun/order/[kode]">;

export default function ClientOrderDetailPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-slate">Memuat detail order…</p>}>
      <ClientOrderDetailContent params={params} />
    </Suspense>
  );
}

async function ClientOrderDetailContent({ params }: Pick<Props, "params">) {
  const { kode } = await params;
  const user = await requireUser(`/akun/order/${encodeURIComponent(kode)}`);
  if (isStaffRole(user.role)) {
    return (
      <div className="space-y-4 rounded-lg border border-line bg-white p-6 md:p-8">
        <h1 className="heading-section text-2xl text-navy-900">Portal Klien</h1>
        <p className="text-sm text-slate">
          Akun internal melihat order melalui dashboard admin, bukan portal klien.
        </p>
        <Button asChild size="cta">
          <Link href="/admin">Buka Dashboard</Link>
        </Button>
      </div>
    );
  }

  const order = await getClientOrderDetail(kode);

  if (!order) {
    return (
      <div className="space-y-4 rounded-lg border border-line bg-white p-6 md:p-8">
        <h1 className="heading-section text-2xl text-navy-900">Order Tidak Ditemukan</h1>
        <p className="text-sm text-slate">
          Kode order tidak tersedia atau tidak dapat diakses dari akun ini.
        </p>
        <Button asChild size="cta">
          <Link href="/akun/order">Kembali ke Order Saya</Link>
        </Button>
      </div>
    );
  }

  const price = packagePriceLabel(order.priceSnapshot);
  const invoices = await listInvoicesForClientOrder(order.id);
  const hasIssued = invoices.some((inv) => inv.status === "ISSUED");
  const bankAccounts = hasIssued ? await listActiveBankAccounts() : [];
  const { enabled: onlinePaymentEnabled } = getMidtransServerConfig();
  const canCancel = order.status === "DRAFT" || order.status === "SUBMITTED";
  const latestRevisionNote =
    order.status === "NEEDS_REVISION"
      ? [...order.statusHistory].reverse().find((h) => h.toStatus === "NEEDS_REVISION")?.note
      : null;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/akun/order"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-700 hover:underline sm:text-sm"
        >
          <ArrowLeft aria-hidden className="size-4" /> Kembali ke Daftar Order
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4 rounded-lg border border-line bg-white p-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-sm font-semibold text-navy-900">{order.code}</span>
              <span
                className={cn(
                  "rounded px-2.5 py-0.5 text-xs font-medium",
                  orderStatusBadgeClasses[order.status],
                )}
              >
                {orderStatusLabels[order.status]}
              </span>
            </div>
            <h1 className="heading-section text-2xl text-navy-900 sm:text-3xl">
              {order.packageNameSnapshot}
            </h1>
            <p className="text-xs text-slate sm:text-sm">
              {order.pkg.category.name} · Perkiraan biaya:{" "}
              <span className="font-medium text-charcoal">
                {price.prefix ? `${price.prefix} ` : ""}
                {price.value}
              </span>
              {order.pkg.estimatedDays && ` · ${order.pkg.estimatedDays}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {order.status === "DRAFT" && (
              <Button asChild size="sm">
                <Link href={`/akun/order/baru?draf=${encodeURIComponent(order.id)}`}>
                  Lanjutkan Pengisian Draf
                </Link>
              </Button>
            )}
            {canCancel && <CancelOrderForm orderId={order.id} />}
          </div>
        </div>
      </div>

      {order.status === "NEEDS_REVISION" && (
        <div
          role="status"
          className="space-y-3 rounded-lg border border-warning/40 bg-warning-soft p-5 text-sm text-warning-text"
        >
          <div className="flex items-start gap-2.5">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-warning" />
            <div className="space-y-1">
              <p className="font-semibold">Order memerlukan perbaikan</p>
              <p>
                {latestRevisionNote ||
                  "Periksa kembali isian formulir dan dokumen persyaratan Anda, lalu kirim ulang untuk diverifikasi."}
              </p>
            </div>
          </div>
        </div>
      )}

      {order.status === "COMPLETED" && (
        <section
          aria-labelledby="result-docs-heading"
          className="space-y-4 rounded-lg border border-success/30 bg-white p-6"
        >
          <div className="flex items-center gap-2">
            <FileCheck2 aria-hidden className="size-5 text-success" />
            <h2 id="result-docs-heading" className="text-lg font-medium text-navy-900">
              Dokumen Hasil Layanan
            </h2>
          </div>
          {order.resultDocs.length === 0 ? (
            <p className="text-sm text-slate">Belum ada dokumen hasil yang dilampirkan.</p>
          ) : (
            <ul className="divide-y divide-line rounded-md border border-line bg-ivory/40">
              {order.resultDocs.map((doc) => (
                <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-charcoal">
                      {doc.file.originalName}
                    </p>
                    <p className="text-xs text-slate">{formatFileSize(doc.file.sizeBytes)}</p>
                  </div>
                  <Button asChild size="cta" variant="gold">
                    <a href={`/api/files/${doc.file.id}`}>
                      <Download aria-hidden /> Unduh Hasil
                    </a>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section
        aria-labelledby="timeline-heading"
        className="space-y-4 rounded-lg border border-line bg-white p-6"
      >
        <div className="flex items-center gap-2">
          <Clock aria-hidden className="size-5 text-gold-700" />
          <h2 id="timeline-heading" className="text-lg font-medium text-navy-900">
            Riwayat &amp; Progres Status
          </h2>
        </div>
        {order.statusHistory.length === 0 ? (
          <p className="text-sm text-slate">Belum ada catatan perubahan status.</p>
        ) : (
          <ol className="relative space-y-4 border-l border-line pl-5">
            {order.statusHistory.map((item, idx) => {
              const isLatest = idx === order.statusHistory.length - 1;
              return (
                <li key={item.id} className="relative space-y-1">
                  <span
                    aria-hidden
                    className={cn(
                      "absolute top-1.5 -left-[1.55rem] size-3 rounded-full border-2 border-white",
                      isLatest ? "bg-gold-500" : "bg-navy-700",
                    )}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "rounded px-2 py-0.5 text-xs font-medium",
                        orderStatusBadgeClasses[item.toStatus],
                      )}
                    >
                      {orderStatusLabels[item.toStatus]}
                    </span>
                    <span className="text-xs text-slate">
                      {dateFormat.format(item.createdAt)} WITA
                    </span>
                  </div>
                  {item.note && (
                    <p className="rounded bg-ivory px-3 py-2 text-sm text-charcoal">{item.note}</p>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {order.status === "NEEDS_REVISION" ? (
        <div className="space-y-6">
          <section aria-labelledby="rev-form-heading" className="space-y-3">
            <h2 id="rev-form-heading" className="text-lg font-medium text-navy-900">
              Perbarui Data Formulir
            </h2>
            <DynamicOrderForm
              orderId={order.id}
              fields={order.fields}
              initialValues={order.inputValues}
              mode="revision"
            />
          </section>

          <section aria-labelledby="rev-docs-heading" className="space-y-3">
            <h2 id="rev-docs-heading" className="text-lg font-medium text-navy-900">
              Perbarui Dokumen Persyaratan
            </h2>
            <RequirementUploaderList
              orderId={order.id}
              requirements={order.pkg.requirements}
              documents={order.requirementDocs}
              showWizardNav={false}
            />
          </section>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-white p-5">
            <p className="text-sm text-slate">
              Pastikan semua perbaikan data dan dokumen telah disimpan sebelum mengirim ulang.
            </p>
            <ResubmitOrderForm orderId={order.id} />
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section
            aria-labelledby="submitted-form-heading"
            className="space-y-3 rounded-lg border border-line bg-white p-6"
          >
            <h2 id="submitted-form-heading" className="text-lg font-medium text-navy-900">
              Data Formulir
            </h2>
            {order.fields.length === 0 ? (
              <p className="text-sm text-slate">Paket ini tidak memiliki isian formulir.</p>
            ) : (
              <dl className="divide-y divide-line">
                {order.fields.map((field) => (
                  <div key={field.name} className="py-3 first:pt-0 last:pb-0">
                    <dt className="text-xs font-medium text-slate">{field.label}</dt>
                    <dd className="mt-1 text-sm whitespace-pre-line text-charcoal">
                      {(order.inputValues[field.name] ?? "").trim() || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section
            aria-labelledby="submitted-docs-heading"
            className="space-y-3 rounded-lg border border-line bg-white p-6"
          >
            <h2 id="submitted-docs-heading" className="text-lg font-medium text-navy-900">
              Dokumen Persyaratan
            </h2>
            {order.requirementDocs.length === 0 ? (
              <p className="text-sm text-slate">Belum ada dokumen persyaratan yang diunggah.</p>
            ) : (
              <ul className="divide-y divide-line">
                {order.requirementDocs.map((doc) => {
                  const req = order.pkg.requirements.find((r) => r.id === doc.requirementId);
                  return (
                    <li
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-navy-700" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-charcoal">
                            {doc.file.originalName}
                          </p>
                          <p className="text-xs text-slate">
                            {req ? `${req.label} · ` : ""}
                            {formatFileSize(doc.file.sizeBytes)}
                          </p>
                        </div>
                      </div>
                      <Button asChild size="sm" variant="outline">
                        <a href={`/api/files/${doc.file.id}`}>
                          <Download aria-hidden /> Unduh
                        </a>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {invoices.length > 0 && (
        <ClientInvoicesPanel
          invoices={invoices}
          bankAccounts={bankAccounts}
          onlinePaymentEnabled={onlinePaymentEnabled}
        />
      )}

      {order.status === "COMPLETED" && order.completedAt && (
        <p className="flex items-center gap-2 text-xs text-slate">
          <CheckCircle2 aria-hidden className="size-4 text-success" />
          Order diselesaikan pada {dateFormat.format(order.completedAt)} WITA.
        </p>
      )}
    </div>
  );
}
