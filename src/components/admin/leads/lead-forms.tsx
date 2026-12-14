"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react";

import { createManualLeadAction, updateLeadAction } from "@/app/(admin)/admin/lead/actions";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import type { LeadStatus } from "@/generated/prisma/enums";
import { formatLeadSource, leadStatusLabels } from "@/lib/admin-labels";
import { roleLabels, type AppRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import {
  idleLeadAdminForm,
  LEAD_LIMITS,
  LEAD_STATUS_VALUES,
  type LeadAdminFormState,
  MANUAL_LEAD_SOURCES,
} from "@/lib/validation/lead";

export type LeadAssigneeOption = {
  id: string;
  name: string;
  role: AppRole;
};

export type LeadServiceGroup = {
  name: string;
  packages: { slug: string; name: string }[];
};

const inputClass =
  "mt-1.5 block w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm text-charcoal transition-colors placeholder:text-slate focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none aria-invalid:border-danger";

export function LeadUpdateForm({
  leadId,
  currentStatus,
  currentAssigneeId,
  assignees,
}: {
  leadId: string;
  currentStatus: LeadStatus;
  currentAssigneeId: string | null;
  assignees: LeadAssigneeOption[];
}) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    updateLeadAction.bind(null, leadId),
    idleLeadAdminForm,
  );

  const v = state.values ?? {};
  const err = state.errors ?? {};

  return (
    <form action={action} onSubmit={onSubmit} noValidate className="space-y-5">
      <LeadNotice state={state} />

      {/* Key mengikuti nilai server agar perubahan terbaru tersinkron, sementara select terkontrol mencegah form.reset() React 19 mengembalikannya ke opsi pertama. */}
      <LeadUpdateFields
        key={`${currentStatus}|${currentAssigneeId ?? ""}`}
        initialStatus={v.status ?? currentStatus}
        initialAssigneeId={v.assigneeId ?? currentAssigneeId ?? ""}
        assignees={assignees}
        errors={err}
      />

      <Button type="submit" size="cta" className="w-full" disabled={pending}>
        {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
        Simpan Perubahan
      </Button>
    </form>
  );
}

function LeadUpdateFields({
  initialStatus,
  initialAssigneeId,
  assignees,
  errors,
}: {
  initialStatus: string;
  initialAssigneeId: string;
  assignees: LeadAssigneeOption[];
  errors: Record<string, string>;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [assigneeId, setAssigneeId] = useState(initialAssigneeId);

  return (
    <>
      <Field id="lead-status" label="Status tindak lanjut" required error={errors.status}>
        <select
          id="lead-status"
          name="status"
          required
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-invalid={errors.status ? true : undefined}
          aria-describedby={errors.status ? "lead-status-error" : undefined}
          className={inputClass}
        >
          {LEAD_STATUS_VALUES.map((st) => (
            <option key={st} value={st}>
              {leadStatusLabels[st]}
            </option>
          ))}
        </select>
      </Field>

      <Field
        id="lead-assigneeId"
        label="Penanggung jawab"
        hint="Pilih staf atau admin yang menindaklanjuti lead ini."
        error={errors.assigneeId}
      >
        <select
          id="lead-assigneeId"
          name="assigneeId"
          value={assigneeId}
          onChange={(e) => setAssigneeId(e.target.value)}
          aria-invalid={errors.assigneeId ? true : undefined}
          aria-describedby={errors.assigneeId ? "lead-assigneeId-error" : undefined}
          className={inputClass}
        >
          <option value="">Belum ditugaskan</option>
          {assignees.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} ({roleLabels[user.role]})
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}

export function ManualLeadForm({
  assignees,
  categories,
}: {
  assignees: LeadAssigneeOption[];
  categories: LeadServiceGroup[];
}) {
  const [state, action, pending] = useActionState(createManualLeadAction, idleLeadAdminForm);

  const v = state.values ?? {};
  const err = state.errors ?? {};

  return (
    <form
      action={action}
      noValidate
      className="space-y-6 rounded-lg border border-line bg-white p-6 md:p-8"
    >
      <LeadNotice state={state} />

      <div className="grid gap-6 md:grid-cols-2">
        <Field id="new-lead-name" label="Nama lengkap" required error={err.name}>
          <input
            id="new-lead-name"
            name="name"
            type="text"
            required
            maxLength={LEAD_LIMITS.name}
            defaultValue={v.name ?? ""}
            aria-invalid={err.name ? true : undefined}
            aria-describedby={err.name ? "new-lead-name-error" : undefined}
            className={inputClass}
          />
        </Field>

        <Field
          id="new-lead-phone"
          label="Nomor telepon / WhatsApp"
          required
          hint="Format Indonesia, mis. 081234567890."
          error={err.phone}
        >
          <input
            id="new-lead-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            maxLength={LEAD_LIMITS.phone}
            placeholder="08xx xxxx xxxx"
            defaultValue={v.phone ?? ""}
            aria-invalid={err.phone ? true : undefined}
            aria-describedby={err.phone ? "new-lead-phone-error" : undefined}
            className={inputClass}
          />
        </Field>

        <Field id="new-lead-email" label="Email" hint="Opsional." error={err.email}>
          <input
            id="new-lead-email"
            name="email"
            type="email"
            maxLength={LEAD_LIMITS.email}
            defaultValue={v.email ?? ""}
            aria-invalid={err.email ? true : undefined}
            aria-describedby={err.email ? "new-lead-email-error" : undefined}
            className={inputClass}
          />
        </Field>

        <Field
          id="new-lead-serviceInterest"
          label="Layanan yang diminati"
          hint="Opsional."
          error={err.serviceInterest}
        >
          <select
            id="new-lead-serviceInterest"
            name="serviceInterest"
            defaultValue={v.serviceInterest ?? ""}
            aria-invalid={err.serviceInterest ? true : undefined}
            aria-describedby={err.serviceInterest ? "new-lead-serviceInterest-error" : undefined}
            className={inputClass}
          >
            <option value="">Belum tahu / lainnya</option>
            {categories.map((group) => (
              <optgroup key={group.name} label={group.name}>
                {group.packages.map((pkg) => (
                  <option key={pkg.slug} value={pkg.slug}>
                    {pkg.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>

        <Field id="new-lead-source" label="Sumber lead" required error={err.source}>
          <select
            id="new-lead-source"
            name="source"
            required
            defaultValue={v.source ?? "whatsapp"}
            aria-invalid={err.source ? true : undefined}
            aria-describedby={err.source ? "new-lead-source-error" : undefined}
            className={inputClass}
          >
            {MANUAL_LEAD_SOURCES.map((src) => (
              <option key={src} value={src}>
                {formatLeadSource(src)}
              </option>
            ))}
          </select>
        </Field>

        <Field id="new-lead-status" label="Status awal" required error={err.status}>
          <select
            id="new-lead-status"
            name="status"
            required
            defaultValue={v.status ?? "NEW"}
            aria-invalid={err.status ? true : undefined}
            aria-describedby={err.status ? "new-lead-status-error" : undefined}
            className={inputClass}
          >
            {LEAD_STATUS_VALUES.map((st) => (
              <option key={st} value={st}>
                {leadStatusLabels[st]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field
        id="new-lead-assigneeId"
        label="Penanggung jawab"
        hint="Opsional."
        error={err.assigneeId}
      >
        <select
          id="new-lead-assigneeId"
          name="assigneeId"
          defaultValue={v.assigneeId ?? ""}
          aria-invalid={err.assigneeId ? true : undefined}
          aria-describedby={err.assigneeId ? "new-lead-assigneeId-error" : undefined}
          className={inputClass}
        >
          <option value="">Belum ditugaskan</option>
          {assignees.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} ({roleLabels[user.role]})
            </option>
          ))}
        </select>
      </Field>

      <Field id="new-lead-message" label="Ringkasan kebutuhan" required error={err.message}>
        <textarea
          id="new-lead-message"
          name="message"
          rows={4}
          required
          maxLength={LEAD_LIMITS.message}
          defaultValue={v.message ?? ""}
          aria-invalid={err.message ? true : undefined}
          aria-describedby={err.message ? "new-lead-message-error" : undefined}
          className={inputClass}
        />
      </Field>

      <div className="rounded-md border border-line bg-ivory/60 p-4">
        <label className="flex items-start gap-3 text-sm text-charcoal">
          <input
            type="checkbox"
            name="consent"
            required
            defaultChecked={v.consent === "on"}
            aria-invalid={err.consent ? true : undefined}
            aria-describedby={err.consent ? "new-lead-consent-error" : undefined}
            className="mt-0.5 size-4 shrink-0 accent-navy-900"
          />
          <span>
            Calon klien telah menyatakan persetujuan agar data kontak dicatat dan ditindaklanjuti
            sesuai UU PDP No. 27 Tahun 2022.
          </span>
        </label>
        {err.consent && (
          <p id="new-lead-consent-error" className="mt-2 text-xs text-danger">
            {err.consent}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <Button type="submit" size="cta" disabled={pending}>
          {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
          Simpan Lead
        </Button>
        <Button asChild variant="outline-navy" size="cta">
          <Link href="/admin/lead">Kembali ke Daftar Lead</Link>
        </Button>
      </div>
    </form>
  );
}

function LeadNotice({ state }: { state: LeadAdminFormState }) {
  if (!state.message || state.status === "idle") return null;
  const ok = state.status === "success";
  const Icon = ok ? CheckCircle2 : CircleAlert;
  return (
    <div
      role={ok ? "status" : "alert"}
      className={cn(
        "flex items-start gap-3 rounded-md border p-4 text-sm",
        ok
          ? "border-success/30 bg-success-soft text-success-text"
          : "border-danger/30 bg-danger-soft text-danger",
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <span>{state.message}</span>
    </div>
  );
}

function Field({
  id,
  label,
  required,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-charcoal">
        {label}
        {required && <span className="ml-1 text-danger">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-slate">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
