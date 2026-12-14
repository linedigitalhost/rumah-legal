"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Download,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";

import {
  archiveRequirementAction,
  uploadRequirementAction,
} from "@/app/(client)/akun/order/baru/actions";
import { FileSizeInput } from "@/components/shared/file-size-input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  formatAcceptedMimes,
  formatFileSize,
  idleOrderFormState,
} from "@/lib/validation/order-form";

export type RequirementItem = {
  id: string;
  label: string;
  description: string | null;
  isRequired: boolean;
  acceptedMime: string[];
  maxFiles: number;
};

export type UploadedRequirementDoc = {
  id: string;
  requirementId: string | null;
  file: {
    id: string;
    originalName: string;
    sizeBytes: number;
  };
};

export function RequirementUploaderList({
  orderId,
  requirements,
  documents,
  showWizardNav = true,
}: {
  orderId: string;
  requirements: RequirementItem[];
  documents: UploadedRequirementDoc[];
  showWizardNav?: boolean;
}) {
  return (
    <div className="space-y-6">
      {requirements.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-6 text-sm text-slate">
          Tidak ada dokumen persyaratan khusus untuk paket ini. Anda dapat langsung meninjau
          ringkasan order.
        </div>
      ) : (
        <div className="space-y-4">
          {requirements.map((req) => {
            const docs = documents.filter((d) => d.requirementId === req.id);
            return (
              <RequirementUploadCard key={req.id} orderId={orderId} requirement={req} docs={docs} />
            );
          })}
        </div>
      )}

      {showWizardNav && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-5">
          <Button asChild size="cta" variant="outline-navy">
            <Link href={`/akun/order/baru?draf=${encodeURIComponent(orderId)}&langkah=formulir`}>
              <ArrowLeft aria-hidden /> Kembali ke Formulir
            </Link>
          </Button>
          <Button asChild size="cta">
            <Link href={`/akun/order/baru?draf=${encodeURIComponent(orderId)}&langkah=ringkasan`}>
              Lanjut ke Ringkasan &amp; Ajukan <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

function RequirementUploadCard({
  orderId,
  requirement,
  docs,
}: {
  orderId: string;
  requirement: RequirementItem;
  docs: UploadedRequirementDoc[];
}) {
  const [uploadState, uploadAction, uploadPending] = useActionState(
    uploadRequirementAction.bind(null, orderId, requirement.id),
    idleOrderFormState,
  );

  const count = docs.length;
  const remaining = Math.max(0, requirement.maxFiles - count);
  const inputId = `upload-req-${requirement.id}`;

  return (
    <section
      aria-labelledby={`req-title-${requirement.id}`}
      className="space-y-4 rounded-lg border border-line bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={`req-title-${requirement.id}`} className="text-base font-medium text-navy-900">
              {requirement.label}
            </h2>
            <span
              className={cn(
                "rounded px-2 py-0.5 text-xs font-medium",
                requirement.isRequired
                  ? "bg-navy-900 text-ivory"
                  : "border border-line bg-ivory text-slate",
              )}
            >
              {requirement.isRequired ? "Wajib" : "Opsional"}
            </span>
          </div>
          {requirement.description && (
            <p className="mt-1 text-sm text-slate">{requirement.description}</p>
          )}
          <p className="mt-1.5 text-xs text-slate">
            Format: {formatAcceptedMimes(requirement.acceptedMime)} · Maks. {requirement.maxFiles}{" "}
            file · Maks. 10 MB per file ({count}/{requirement.maxFiles} terunggah)
          </p>
        </div>

        {count > 0 && (
          <span className="inline-flex items-center gap-1 rounded-md bg-success-soft px-2.5 py-1 text-xs font-medium text-success-text">
            <CheckCircle2 aria-hidden className="size-3.5" /> Terunggah
          </span>
        )}
      </div>

      {docs.length > 0 && (
        <ul className="divide-y divide-line rounded-md border border-line bg-ivory/40">
          {docs.map((doc) => (
            <UploadedFileRow key={doc.id} orderId={orderId} doc={doc} />
          ))}
        </ul>
      )}

      {uploadState.status !== "idle" && uploadState.message && (
        <div
          role={uploadState.status === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start gap-2 rounded-md border p-3 text-xs sm:text-sm",
            uploadState.status === "error"
              ? "border-danger/30 bg-danger-soft text-danger"
              : "border-success/30 bg-success-soft text-success-text",
          )}
        >
          {uploadState.status === "error" ? (
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          ) : (
            <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" />
          )}
          <span>{uploadState.message}</span>
        </div>
      )}

      {remaining > 0 ? (
        <form action={uploadAction} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <label htmlFor={inputId} className="sr-only">
              Pilih file untuk {requirement.label}
            </label>
            <FileSizeInput
              id={inputId}
              name="file"
              accept={requirement.acceptedMime.join(",")}
              required
              className="block w-full rounded-md border border-line bg-white px-3 py-2 text-xs text-charcoal file:mr-3 file:rounded file:border-0 file:bg-ivory file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-navy-900 hover:file:bg-gold-300/30 sm:text-sm"
            />
          </div>
          <Button type="submit" size="cta" variant="outline-navy" disabled={uploadPending}>
            {uploadPending ? (
              <Loader2 aria-hidden className="animate-spin" />
            ) : (
              <Upload aria-hidden />
            )}
            {uploadPending ? "Mengunggah…" : "Unggah"}
          </Button>
        </form>
      ) : (
        <p className="text-xs text-slate">
          Batas maksimal file tercapai. Hapus file lama di atas bila ingin mengganti.
        </p>
      )}
    </section>
  );
}

function UploadedFileRow({ orderId, doc }: { orderId: string; doc: UploadedRequirementDoc }) {
  const [state, action, pending] = useActionState(
    archiveRequirementAction.bind(null, orderId, doc.id),
    idleOrderFormState,
  );

  return (
    <li className="space-y-2 p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <FileText aria-hidden className="size-4 shrink-0 text-navy-700" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-charcoal">{doc.file.originalName}</p>
            <p className="text-xs text-slate">{formatFileSize(doc.file.sizeBytes)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild size="sm" variant="outline">
            <a href={`/api/files/${doc.file.id}`}>
              <Download aria-hidden /> Unduh
            </a>
          </Button>
          <form action={action}>
            <Button
              type="submit"
              size="sm"
              variant="ghost"
              disabled={pending}
              aria-label={`Hapus ${doc.file.originalName}`}
              className="text-danger hover:bg-danger-soft hover:text-danger"
            >
              {pending ? <Loader2 aria-hidden className="animate-spin" /> : <Trash2 aria-hidden />}
              Hapus
            </Button>
          </form>
        </div>
      </div>

      {state.status === "error" && state.message && (
        <p role="alert" className="text-xs text-danger">
          {state.message}
        </p>
      )}
    </li>
  );
}
