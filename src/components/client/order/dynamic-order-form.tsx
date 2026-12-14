"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2, CircleAlert, Loader2, Save } from "lucide-react";

import { saveOrderFormAction } from "@/app/(client)/akun/order/baru/actions";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  type FormFieldDef,
  idleOrderFormState,
  ORDER_FORM_LIMITS,
} from "@/lib/validation/order-form";

const inputClass =
  "mt-1.5 block w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm text-charcoal transition-colors placeholder:text-slate focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none aria-invalid:border-danger";

export function DynamicOrderForm({
  orderId,
  fields,
  initialValues,
  mode = "wizard",
}: {
  orderId: string;
  fields: FormFieldDef[];
  initialValues: Record<string, string>;
  mode?: "wizard" | "revision";
}) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    saveOrderFormAction.bind(null, orderId),
    idleOrderFormState,
  );

  if (fields.length === 0) {
    if (mode === "revision") {
      return (
        <p className="rounded-lg border border-line bg-white p-5 text-sm text-slate">
          Paket ini tidak memerlukan isian formulir tambahan.
        </p>
      );
    }
    return (
      <div className="space-y-5 rounded-lg border border-line bg-white p-6">
        <p className="text-sm leading-relaxed text-slate">
          Paket ini tidak memerlukan isian formulir tambahan. Anda dapat langsung melanjutkan ke
          langkah pengunggahan dokumen persyaratan.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="cta">
            <Link href={`/akun/order/baru?draf=${encodeURIComponent(orderId)}&langkah=dokumen`}>
              Lanjut ke Unggah Dokumen <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button asChild size="cta" variant="outline">
            <Link href="/akun/order/baru">Simpan &amp; Lanjutkan Nanti</Link>
          </Button>
        </div>
      </div>
    );
  }

  const values = state.values ?? initialValues;
  const errors = state.errors ?? {};

  return (
    <form
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-6 rounded-lg border border-line bg-white p-6 md:p-8"
    >
      {state.status !== "idle" && state.message && (
        <div
          role={state.status === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start gap-2.5 rounded-md border p-4 text-sm",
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
      )}

      <div className="space-y-5">
        {fields.map((field) => (
          <DynamicField
            key={field.name}
            field={field}
            initialValue={values[field.name] ?? ""}
            error={errors[field.name]}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        {mode === "revision" ? (
          <Button
            type="submit"
            name="intent"
            value="revision"
            size="cta"
            variant="outline-navy"
            disabled={pending}
          >
            {pending ? <Loader2 aria-hidden className="animate-spin" /> : <Save aria-hidden />}
            Simpan Perubahan Formulir
          </Button>
        ) : (
          <>
            <Button asChild size="cta" variant="outline">
              <Link href="/akun/order/baru">Simpan &amp; Lanjutkan Nanti</Link>
            </Button>

            <div className="flex flex-wrap gap-3">
              <Button
                type="submit"
                name="intent"
                value="stay"
                size="cta"
                variant="outline-navy"
                disabled={pending}
              >
                {pending ? <Loader2 aria-hidden className="animate-spin" /> : <Save aria-hidden />}
                Simpan Draf
              </Button>
              <Button type="submit" name="intent" value="next" size="cta" disabled={pending}>
                {pending && <Loader2 aria-hidden className="animate-spin" />}
                Simpan &amp; Lanjut ke Dokumen
                <ArrowRight aria-hidden />
              </Button>
            </div>
          </>
        )}
      </div>
    </form>
  );
}

function DynamicField({
  field,
  initialValue,
  error,
}: {
  field: FormFieldDef;
  initialValue: string;
  error?: string;
}) {
  const [selectValue, setSelectValue] = useState(initialValue);
  const id = `order-field-${field.name}`;
  const errorId = `${id}-error`;
  const helpId = field.help ? `${id}-help` : undefined;
  const describedBy =
    [error ? errorId : null, helpId ?? null].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-charcoal">
        {field.label}
        {field.required && <span className="ml-1 text-danger">*</span>}
      </label>

      {field.type === "textarea" && (
        <textarea
          id={id}
          name={field.name}
          rows={4}
          required={field.required}
          maxLength={ORDER_FORM_LIMITS.textareaMax}
          defaultValue={initialValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={inputClass}
        />
      )}

      {field.type === "text" && (
        <input
          id={id}
          name={field.name}
          type="text"
          required={field.required}
          maxLength={ORDER_FORM_LIMITS.textMax}
          defaultValue={initialValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={inputClass}
        />
      )}

      {field.type === "number" && (
        <input
          id={id}
          name={field.name}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          required={field.required}
          defaultValue={initialValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={inputClass}
        />
      )}

      {field.type === "date" && (
        <input
          id={id}
          name={field.name}
          type="date"
          required={field.required}
          defaultValue={initialValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={inputClass}
        />
      )}

      {field.type === "select" && (
        <select
          id={id}
          name={field.name}
          required={field.required}
          value={selectValue}
          onChange={(e) => setSelectValue(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={inputClass}
        >
          <option value="">Pilih…</option>
          {(field.options ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      )}

      {field.help && (
        <p id={helpId} className="mt-1.5 text-xs text-slate">
          {field.help}
        </p>
      )}

      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
