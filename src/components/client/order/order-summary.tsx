"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowLeft, CheckCircle2, CircleAlert, Download, Loader2, Send } from "lucide-react";

import { createDraftAction, submitOrderAction } from "@/app/(client)/akun/order/baru/actions";
import { Button } from "@/components/ui/button";
import { packagePriceLabel } from "@/lib/money";
import { cn } from "@/lib/utils";
import { type FormFieldDef, idleOrderFormState } from "@/lib/validation/order-form";
import type { RequirementItem, UploadedRequirementDoc } from "./requirement-uploader";

export function StartDraftButton({
  packageId,
  label = "Buat Draf & Mulai Mengisi",
  variant = "default",
}: {
  packageId: string;
  label?: string;
  variant?: "default" | "outline-navy";
}) {
  const [state, action, pending] = useActionState(
    createDraftAction.bind(null, packageId),
    idleOrderFormState,
  );

  return (
    <form action={action} className="space-y-2">
      <Button
        type="submit"
        size="cta"
        variant={variant}
        disabled={pending}
        className="w-full sm:w-auto"
      >
        {pending && <Loader2 aria-hidden className="animate-spin" />}
        {label}
      </Button>
      {state.status === "error" && state.message && (
        <p role="alert" className="text-xs text-danger">
          {state.message}
        </p>
      )}
    </form>
  );
}

export function OrderSummaryStep({
  orderId,
  orderCode,
  categoryName,
  packageName,
  priceFrom,
  estimatedDays,
  fields,
  inputValues,
  requirements,
  documents,
}: {
  orderId: string;
  orderCode: string;
  categoryName: string;
  packageName: string;
  priceFrom: number;
  estimatedDays: string | null;
  fields: FormFieldDef[];
  inputValues: Record<string, string>;
  requirements: RequirementItem[];
  documents: UploadedRequirementDoc[];
}) {
  const [state, action, pending] = useActionState(
    submitOrderAction.bind(null, orderId),
    idleOrderFormState,
  );

  const price = packagePriceLabel(priceFrom);
  const missingFields = fields.filter((f) => f.required && !(inputValues[f.name] ?? "").trim());
  const missingDocs = requirements.filter(
    (r) => r.isRequired && !documents.some((d) => d.requirementId === r.id),
  );

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-line bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="text-xs tracking-wide text-gold-700 uppercase">{categoryName}</p>
            <h2 className="mt-1 text-xl text-navy-900">{packageName}</h2>
            <p className="mt-1 text-xs text-slate">Kode Draf: {orderCode}</p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate">{price.prefix ?? "Biaya"}</p>
            <p className="font-heading text-xl text-navy-900">{price.value}</p>
            {estimatedDays && <p className="mt-0.5 text-xs text-slate">{estimatedDays}</p>}
          </div>
        </div>

        <div className="mt-6 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-medium text-navy-900">Data Formulir</h3>
              <Link
                href={`/akun/order/baru?draf=${encodeURIComponent(orderId)}&langkah=formulir`}
                className="text-xs font-medium text-navy-700 hover:underline"
              >
                Ubah Formulir
              </Link>
            </div>
            {fields.length === 0 ? (
              <p className="mt-2 text-sm text-slate">Tidak ada isian formulir tambahan.</p>
            ) : (
              <dl className="mt-3 divide-y divide-line rounded-md border border-line">
                {fields.map((field) => {
                  const val = (inputValues[field.name] ?? "").trim();
                  return (
                    <div
                      key={field.name}
                      className="grid gap-1 p-3.5 sm:grid-cols-[14rem_1fr] sm:gap-4"
                    >
                      <dt className="text-xs font-medium text-slate sm:text-sm">
                        {field.label}
                        {field.required && <span className="ml-0.5 text-danger">*</span>}
                      </dt>
                      <dd className="text-sm whitespace-pre-line text-charcoal">
                        {val || (
                          <span
                            className={cn(
                              "text-xs",
                              field.required ? "font-medium text-danger" : "text-slate",
                            )}
                          >
                            {field.required ? "Belum diisi" : "—"}
                          </span>
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-medium text-navy-900">Dokumen Persyaratan</h3>
              <Link
                href={`/akun/order/baru?draf=${encodeURIComponent(orderId)}&langkah=dokumen`}
                className="text-xs font-medium text-navy-700 hover:underline"
              >
                Kelola Dokumen
              </Link>
            </div>
            {requirements.length === 0 ? (
              <p className="mt-2 text-sm text-slate">Tidak ada dokumen persyaratan khusus.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line rounded-md border border-line">
                {requirements.map((req) => {
                  const docs = documents.filter((d) => d.requirementId === req.id);
                  const ok = docs.length > 0;
                  return (
                    <li key={req.id} className="space-y-2 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium text-charcoal">
                          {req.label}
                          {!req.isRequired && (
                            <span className="ml-1.5 text-xs font-normal text-slate">
                              (Opsional)
                            </span>
                          )}
                        </span>
                        {ok ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-success-text">
                            <CheckCircle2 aria-hidden className="size-3.5" /> {docs.length} file
                          </span>
                        ) : (
                          <span
                            className={cn(
                              "text-xs",
                              req.isRequired ? "font-medium text-danger" : "text-slate",
                            )}
                          >
                            {req.isRequired ? "Belum diunggah (Wajib)" : "Belum diunggah"}
                          </span>
                        )}
                      </div>
                      {docs.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {docs.map((doc) => (
                            <a
                              key={doc.id}
                              href={`/api/files/${doc.file.id}`}
                              className="inline-flex items-center gap-1.5 rounded border border-line bg-ivory px-2.5 py-1 text-xs text-navy-900 hover:border-navy-700"
                            >
                              <Download aria-hidden className="size-3" />
                              <span className="max-w-[14rem] truncate">
                                {doc.file.originalName}
                              </span>
                            </a>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {(missingFields.length > 0 || missingDocs.length > 0) && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-md border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text"
        >
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
          <div className="space-y-1">
            <p className="font-medium">Lengkapi hal berikut sebelum mengajukan order:</p>
            <ul className="list-disc pl-5 text-xs sm:text-sm">
              {missingFields.length > 0 && (
                <li>{missingFields.length} isian formulir wajib belum diisi.</li>
              )}
              {missingDocs.length > 0 && (
                <li>Dokumen wajib belum lengkap: {missingDocs.map((d) => d.label).join(", ")}.</li>
              )}
            </ul>
          </div>
        </div>
      )}

      {state.status === "error" && state.message && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
        >
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-5">
        <div className="flex flex-wrap gap-3">
          <Button asChild size="cta" variant="outline-navy">
            <Link href={`/akun/order/baru?draf=${encodeURIComponent(orderId)}&langkah=dokumen`}>
              <ArrowLeft aria-hidden /> Kembali ke Dokumen
            </Link>
          </Button>
          <Button asChild size="cta" variant="outline">
            <Link href="/akun/order/baru">Simpan &amp; Lanjutkan Nanti</Link>
          </Button>
        </div>

        <form action={action}>
          <Button type="submit" size="cta" variant="gold" disabled={pending}>
            {pending ? <Loader2 aria-hidden className="animate-spin" /> : <Send aria-hidden />}
            Ajukan Order
          </Button>
        </form>
      </div>
    </div>
  );
}
