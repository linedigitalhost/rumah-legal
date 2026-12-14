"use client";

import { useActionState, useState } from "react";
import {
  CheckCircle2,
  CircleAlert,
  Download,
  FileCheck2,
  Loader2,
  Lock,
  Trash2,
  Upload,
} from "lucide-react";

import {
  addInternalNoteAction,
  archiveResultDocumentAction,
  assignOrderAction,
  transitionAdminOrderAction,
  uploadResultDocumentAction,
} from "@/app/(admin)/admin/order/actions";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { FileSizeInput } from "@/components/shared/file-size-input";
import { Button } from "@/components/ui/button";
import { orderStatusLabels } from "@/lib/labels";
import { NOTE_MAX, type TransitionRule } from "@/lib/order-status";
import { type AppRole, roleLabels } from "@/lib/roles";
import { cn } from "@/lib/utils";
import {
  idleOrderAdminState,
  INTERNAL_NOTE_MAX,
  type OrderAdminActionState,
} from "@/lib/validation/order";
import { formatFileSize } from "@/lib/validation/order-form";

const inputClass =
  "mt-1.5 block w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm text-charcoal transition-colors placeholder:text-slate focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none aria-invalid:border-danger";

export type OrderAssigneeOption = {
  id: string;
  name: string;
  role: AppRole;
};

function ActionNotice({ state }: { state: OrderAdminActionState }) {
  if (state.status === "idle" || !state.message) return null;
  return (
    <div
      role={state.status === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-md border p-3.5 text-xs sm:text-sm",
        state.status === "error"
          ? "border-danger/30 bg-danger-soft text-danger"
          : "border-success/30 bg-success-soft text-success-text",
      )}
    >
      {state.status === "error" ? (
        <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      ) : (
        <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" />
      )}
      <span>{state.message}</span>
    </div>
  );
}

export function AssignOrderForm({
  orderId,
  currentAssigneeId,
  assignees,
}: {
  orderId: string;
  currentAssigneeId: string | null;
  assignees: OrderAssigneeOption[];
}) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    assignOrderAction.bind(null, orderId),
    idleOrderAdminState,
  );

  return (
    <form action={action} onSubmit={onSubmit} className="space-y-4">
      <ActionNotice state={state} />
      <AssignSelectField
        key={currentAssigneeId ?? ""}
        initialValue={currentAssigneeId ?? ""}
        assignees={assignees}
      />
      <Button type="submit" size="cta" variant="outline-navy" className="w-full" disabled={pending}>
        {pending && <Loader2 aria-hidden className="animate-spin" />}
        Simpan Penugasan
      </Button>
    </form>
  );
}

function AssignSelectField({
  initialValue,
  assignees,
}: {
  initialValue: string;
  assignees: OrderAssigneeOption[];
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <div>
      <label htmlFor="order-assigneeId" className="block text-sm font-medium text-charcoal">
        Penanggung jawab
      </label>
      <select
        id="order-assigneeId"
        name="assigneeId"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className={inputClass}
      >
        <option value="">Belum ditugaskan</option>
        {assignees.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name} ({roleLabels[u.role]})
          </option>
        ))}
      </select>
    </div>
  );
}

export function TransitionOrderForm({
  orderId,
  currentStatus,
  transitions,
}: {
  orderId: string;
  currentStatus: string;
  transitions: TransitionRule[];
}) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    transitionAdminOrderAction.bind(null, orderId),
    idleOrderAdminState,
  );

  if (transitions.length === 0) {
    // Pesan hasil tetap tampil: setelah transisi, sering tidak ada lagi pilihan berikutnya.
    return (
      <div className="space-y-4">
        <ActionNotice state={state} />
        <p className="text-xs text-slate">
          Tidak ada perubahan status yang tersedia untuk peran atau status order saat ini.
        </p>
      </div>
    );
  }

  return (
    <form action={action} onSubmit={onSubmit} noValidate className="space-y-4">
      <ActionNotice state={state} />
      <TransitionFields key={currentStatus} transitions={transitions} />
      <Button type="submit" size="cta" className="w-full" disabled={pending}>
        {pending && <Loader2 aria-hidden className="animate-spin" />}
        Perbarui Status Order
      </Button>
    </form>
  );
}

function TransitionFields({ transitions }: { transitions: TransitionRule[] }) {
  const [target, setTarget] = useState<string>(transitions[0]?.to ?? "");
  const [note, setNote] = useState("");
  const activeRule = transitions.find((r) => r.to === target);

  return (
    <>
      <div>
        <label htmlFor="order-next-status" className="block text-sm font-medium text-charcoal">
          Ubah status menjadi
        </label>
        <select
          id="order-next-status"
          name="to"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          className={inputClass}
        >
          {transitions.map((rule) => (
            <option key={rule.to} value={rule.to}>
              {orderStatusLabels[rule.to]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="order-transition-note" className="block text-sm font-medium text-charcoal">
          Catatan perubahan status (tampil ke klien)
          {activeRule?.noteRequired && <span className="ml-1 text-danger">*</span>}
        </label>
        <textarea
          id="order-transition-note"
          name="note"
          rows={3}
          maxLength={NOTE_MAX}
          required={Boolean(activeRule?.noteRequired)}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={
            activeRule?.noteRequired
              ? "Jelaskan alasan penolakan atau berkas yang perlu diperbaiki klien…"
              : "Catatan progres opsional untuk klien…"
          }
          className={inputClass}
        />
        <p className="mt-1 text-xs text-slate">
          {activeRule?.noteRequired
            ? "Wajib diisi untuk status ini dan akan terlihat di timeline klien."
            : activeRule?.requiresResult
              ? "Minimal satu dokumen hasil wajib sudah diunggah sebelum menyelesaikan order."
              : "Opsional. Bila diisi, catatan tampil pada riwayat status klien."}
        </p>
      </div>
    </>
  );
}

export type ResultDocItem = {
  id: string;
  file: {
    id: string;
    originalName: string;
    sizeBytes: number;
  };
};

export function ResultDocumentsManager({
  orderId,
  canUpload,
  documents,
}: {
  orderId: string;
  canUpload: boolean;
  documents: ResultDocItem[];
}) {
  const [state, action, pending] = useActionState(
    uploadResultDocumentAction.bind(null, orderId),
    idleOrderAdminState,
  );

  return (
    <section
      aria-labelledby="admin-result-docs-heading"
      className="space-y-4 rounded-lg border border-line bg-white p-6"
    >
      <div className="flex items-center gap-2">
        <FileCheck2 aria-hidden className="size-5 text-gold-700" />
        <h2 id="admin-result-docs-heading" className="text-lg font-medium text-navy-900">
          Dokumen Hasil Pekerjaan
        </h2>
      </div>
      <p className="text-xs text-slate">
        Dokumen hasil (akta, SK, NIB, laporan) baru dapat dilihat &amp; diunduh oleh klien setelah
        status order berubah menjadi <strong>Selesai</strong>. Format: PDF, JPG, PNG, atau DOCX
        (maks. 10 MB).
      </p>

      {documents.length === 0 ? (
        <p className="rounded-md border border-dashed border-line bg-ivory/40 p-4 text-xs text-slate">
          Belum ada dokumen hasil yang diunggah.
        </p>
      ) : (
        <ul className="divide-y divide-line rounded-md border border-line bg-ivory/40">
          {documents.map((doc) => (
            <ResultDocRow key={doc.id} orderId={orderId} doc={doc} canManage={canUpload} />
          ))}
        </ul>
      )}

      {canUpload ? (
        <form action={action} className="space-y-3 border-t border-line pt-4">
          <ActionNotice state={state} />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <label htmlFor="result-file-input" className="sr-only">
                Pilih file dokumen hasil
              </label>
              <FileSizeInput
                id="result-file-input"
                name="file"
                accept=".pdf,.jpg,.jpeg,.png,.docx,application/pdf,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                required
                className="block w-full rounded-md border border-line bg-white px-3 py-2 text-xs text-charcoal file:mr-3 file:rounded file:border-0 file:bg-ivory file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-navy-900 sm:text-sm"
              />
            </div>
            <Button type="submit" size="cta" variant="outline-navy" disabled={pending}>
              {pending ? <Loader2 aria-hidden className="animate-spin" /> : <Upload aria-hidden />}
              {pending ? "Mengunggah…" : "Unggah Hasil"}
            </Button>
          </div>
        </form>
      ) : (
        <p className="text-xs text-slate">
          Pengunggahan atau penghapusan dokumen hasil hanya aktif saat status order{" "}
          <strong>Diproses</strong> oleh penanggung jawab/admin.
        </p>
      )}
    </section>
  );
}

function ResultDocRow({
  orderId,
  doc,
  canManage,
}: {
  orderId: string;
  doc: ResultDocItem;
  canManage: boolean;
}) {
  const [state, action, pending] = useActionState(
    archiveResultDocumentAction.bind(null, orderId, doc.id),
    idleOrderAdminState,
  );

  return (
    <li className="space-y-2 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-charcoal">{doc.file.originalName}</p>
          <p className="text-xs text-slate">{formatFileSize(doc.file.sizeBytes)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild size="sm" variant="outline">
            <a href={`/api/files/${doc.file.id}`}>
              <Download aria-hidden /> Unduh
            </a>
          </Button>
          {canManage && (
            <form action={action}>
              <Button
                type="submit"
                size="sm"
                variant="ghost"
                disabled={pending}
                className="text-danger hover:bg-danger-soft hover:text-danger"
              >
                {pending ? (
                  <Loader2 aria-hidden className="animate-spin" />
                ) : (
                  <Trash2 aria-hidden />
                )}
                Hapus
              </Button>
            </form>
          )}
        </div>
      </div>
      <ActionNotice state={state} />
    </li>
  );
}

export type InternalNoteItem = {
  id: string;
  body: string;
  createdAt: Date;
  author: { name: string; role: AppRole };
};

const noteDateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

export function InternalNotesPanel({
  orderId,
  canCreate,
  notes,
}: {
  orderId: string;
  canCreate: boolean;
  notes: InternalNoteItem[];
}) {
  const [state, action, pending] = useActionState(
    addInternalNoteAction.bind(null, orderId),
    idleOrderAdminState,
  );

  return (
    <section
      aria-labelledby="internal-notes-heading"
      className="space-y-4 rounded-lg border border-line bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lock aria-hidden className="size-4 text-navy-700" />
          <h2 id="internal-notes-heading" className="text-lg font-medium text-navy-900">
            Catatan Internal Tim
          </h2>
        </div>
        <span className="rounded bg-ivory px-2.5 py-0.5 text-xs font-medium text-slate">
          Tidak tampil ke klien
        </span>
      </div>

      {canCreate && (
        <form action={action} noValidate className="space-y-3 border-b border-line pb-4">
          <ActionNotice state={state} />
          <div>
            <label htmlFor="internal-note-body" className="sr-only">
              Tambah catatan internal
            </label>
            <textarea
              id="internal-note-body"
              name="body"
              rows={3}
              required
              maxLength={INTERNAL_NOTE_MAX}
              placeholder="Tulis catatan koordinasi internal (nomor akta sementara, kendala notaris, dll.)…"
              className={inputClass}
            />
          </div>
          <Button type="submit" size="sm" variant="outline-navy" disabled={pending}>
            {pending && <Loader2 aria-hidden className="animate-spin" />}
            Simpan Catatan Internal
          </Button>
        </form>
      )}

      {notes.length === 0 ? (
        <p className="text-xs text-slate">Belum ada catatan internal.</p>
      ) : (
        <ul className="space-y-3">
          {notes.map((item) => (
            <li key={item.id} className="rounded-md border border-line bg-ivory/50 p-3.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate">
                <span className="font-medium text-charcoal">
                  {item.author.name} ({roleLabels[item.author.role]})
                </span>
                <span>{noteDateFormat.format(item.createdAt)} WITA</span>
              </div>
              <p className="mt-1.5 whitespace-pre-line text-charcoal">{item.body}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
