import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Clock, Download, Eye, FileText, Mail, Phone, User } from "lucide-react";

import {
  AssignOrderForm,
  InternalNotesPanel,
  ResultDocumentsManager,
  TransitionOrderForm,
} from "@/components/admin/orders/order-admin-forms";
import { OrderInvoicesPanel } from "@/components/admin/orders/order-invoices-panel";
import { Button } from "@/components/ui/button";
import { defaultInvoiceDueDate, toWitaDateInput } from "@/lib/invoice";
import { orderStatusBadgeClasses, orderStatusLabels } from "@/lib/labels";
import { packagePriceLabel } from "@/lib/money";
import { availableTransitions } from "@/lib/order-status";
import { roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { formatFileSize } from "@/lib/validation/order-form";
import { requireRole } from "@/server/auth/session";
import { INVOICE_VIEWERS, listInvoicesForOrderAdmin } from "@/server/services/invoice.service";
import { getAdminOrder, ORDER_VIEWERS } from "@/server/services/order-admin.service";

export const metadata: Metadata = { title: "Detail Order" };

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

type Props = PageProps<"/admin/order/[id]">;

export default function AdminOrderDetailPage({ params }: Props) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/order"
        className="inline-flex items-center gap-2 text-sm text-navy-700 hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Kembali ke daftar order
      </Link>

      <Suspense fallback={<p className="text-sm text-slate">Memuat detail order…</p>}>
        <AdminOrderDetailContent params={params} />
      </Suspense>
    </div>
  );
}

async function AdminOrderDetailContent({ params }: Pick<Props, "params">) {
  await requireRole(ORDER_VIEWERS, "/admin/order");
  const { id } = await params;
  const data = await getAdminOrder(id);

  if (!data) {
    return (
      <div className="rounded-lg border border-line bg-white p-8">
        <h1 className="heading-section text-2xl text-navy-900">Order tidak ditemukan</h1>
        <p className="mt-2 text-sm text-slate">
          Order tidak tersedia atau tidak berada dalam cakupan akses akun Anda.
        </p>
        <Button asChild size="cta" className="mt-6">
          <Link href="/admin/order">Kembali ke Daftar Order</Link>
        </Button>
      </div>
    );
  }

  const { actor, order, assignees, canAssign, canManageNotes, canUploadResult } = data;
  const canViewInvoices = INVOICE_VIEWERS.includes(actor.role);
  const canManageInvoices = actor.role === "ADMIN" || actor.role === "SUPER_ADMIN";
  const invoices = canViewInvoices ? await listInvoicesForOrderAdmin(order.id) : [];
  const defaultDueDateYmd = toWitaDateInput(defaultInvoiceDueDate());
  const price = packagePriceLabel(order.priceSnapshot);
  const transitions = availableTransitions(actor, {
    status: order.status,
    clientId: order.clientId,
    assigneeId: order.assigneeId,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-line bg-white p-6">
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
            {order.package.category.name} ·{" "}
            <span className="font-medium text-charcoal">
              {price.prefix ? `${price.prefix} ` : ""}
              {price.value}
            </span>
            {order.package.estimatedDays && ` · ${order.package.estimatedDays}`}
          </p>
        </div>

        <dl className="grid gap-1 text-xs text-slate sm:text-right">
          <div>
            <dt className="inline">Dibuat: </dt>
            <dd className="inline text-charcoal">{dateFormat.format(order.createdAt)} WITA</dd>
          </div>
          {order.submittedAt && (
            <div>
              <dt className="inline">Diajukan: </dt>
              <dd className="inline text-charcoal">{dateFormat.format(order.submittedAt)} WITA</dd>
            </div>
          )}
          {order.completedAt && (
            <div>
              <dt className="inline">Selesai: </dt>
              <dd className="inline text-charcoal">{dateFormat.format(order.completedAt)} WITA</dd>
            </div>
          )}
        </dl>
      </div>

      {actor.role === "DIRECTOR" && (
        <div className="flex items-center gap-2.5 rounded-md border border-line bg-white p-4 text-xs text-slate">
          <Eye aria-hidden className="size-4 text-navy-700" />
          <span>
            Mode lihat (Direksi): Anda dapat memantau seluruh progres tanpa mengubah data.
          </span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <section
            aria-labelledby="admin-client-info-heading"
            className="space-y-3 rounded-lg border border-line bg-white p-6"
          >
            <h2 id="admin-client-info-heading" className="text-lg font-medium text-navy-900">
              Informasi Klien
            </h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <div className="flex items-start gap-2">
                <User aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-700" />
                <div>
                  <dt className="text-xs text-slate">Nama</dt>
                  <dd className="font-medium text-charcoal">{order.client.name}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Mail aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-700" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate">Email</dt>
                  <dd className="truncate text-charcoal">{order.client.email}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Phone aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-700" />
                <div>
                  <dt className="text-xs text-slate">Telepon</dt>
                  <dd className="text-charcoal">{order.client.phone || "—"}</dd>
                </div>
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="admin-form-data-heading"
            className="space-y-3 rounded-lg border border-line bg-white p-6"
          >
            <h2 id="admin-form-data-heading" className="text-lg font-medium text-navy-900">
              Data Formulir Klien
            </h2>
            {order.fields.length === 0 ? (
              <p className="text-sm text-slate">
                Paket ini tidak memiliki formulir isian tambahan.
              </p>
            ) : (
              <dl className="divide-y divide-line rounded-md border border-line">
                {order.fields.map((field) => (
                  <div
                    key={field.name}
                    className="grid gap-1 p-3.5 sm:grid-cols-[14rem_1fr] sm:gap-4"
                  >
                    <dt className="text-xs font-medium text-slate">{field.label}</dt>
                    <dd className="text-sm whitespace-pre-line text-charcoal">
                      {(order.inputValues[field.name] ?? "").trim() || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section
            aria-labelledby="admin-req-docs-heading"
            className="space-y-3 rounded-lg border border-line bg-white p-6"
          >
            <h2 id="admin-req-docs-heading" className="text-lg font-medium text-navy-900">
              Dokumen Persyaratan Klien
            </h2>
            {order.requirementDocs.length === 0 ? (
              <p className="text-sm text-slate">Belum ada dokumen persyaratan yang diunggah.</p>
            ) : (
              <ul className="divide-y divide-line rounded-md border border-line">
                {order.requirementDocs.map((doc) => {
                  const req = order.package.requirements.find((r) => r.id === doc.requirementId);
                  return (
                    <li
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3.5"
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

          <ResultDocumentsManager
            orderId={order.id}
            canUpload={canUploadResult}
            documents={order.resultDocs}
          />

          {canViewInvoices && (
            <OrderInvoicesPanel
              orderId={order.id}
              orderStatus={order.status}
              priceSnapshot={order.priceSnapshot}
              defaultDueDateYmd={defaultDueDateYmd}
              canManage={canManageInvoices}
              canDownloadPdf={canManageInvoices}
              invoices={invoices}
            />
          )}

          <InternalNotesPanel orderId={order.id} canCreate={canManageNotes} notes={order.notes} />
        </div>

        <aside className="space-y-6">
          <section className="space-y-4 rounded-lg border border-line bg-white p-6">
            <h2 className="text-lg font-medium text-navy-900">Penugasan</h2>
            {canAssign ? (
              <AssignOrderForm
                orderId={order.id}
                currentAssigneeId={order.assigneeId}
                assignees={assignees}
              />
            ) : (
              <p className="text-sm text-charcoal">
                {order.assignee
                  ? `${order.assignee.name} (${roleLabels[order.assignee.role]})`
                  : "Belum ditugaskan"}
              </p>
            )}
          </section>

          <section className="space-y-4 rounded-lg border border-line bg-white p-6">
            <h2 className="text-lg font-medium text-navy-900">Proses Status</h2>
            <TransitionOrderForm
              orderId={order.id}
              currentStatus={order.status}
              transitions={transitions}
            />
          </section>

          <section className="space-y-4 rounded-lg border border-line bg-white p-6">
            <div className="flex items-center gap-2">
              <Clock aria-hidden className="size-4 text-gold-700" />
              <h2 className="text-lg font-medium text-navy-900">Riwayat Status</h2>
            </div>
            <ol className="relative space-y-4 border-l border-line pl-4">
              {order.statusHistory.map((item) => (
                <li key={item.id} className="relative space-y-1 text-xs">
                  <span
                    aria-hidden
                    className="absolute top-1.5 -left-[1.28rem] size-2.5 rounded-full bg-navy-700"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 font-medium",
                        orderStatusBadgeClasses[item.toStatus],
                      )}
                    >
                      {orderStatusLabels[item.toStatus]}
                    </span>
                    <span className="text-slate">· {item.changedBy.name}</span>
                  </div>
                  <p className="text-slate">{dateFormat.format(item.createdAt)} WITA</p>
                  {item.note && <p className="rounded bg-ivory p-2 text-charcoal">{item.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
