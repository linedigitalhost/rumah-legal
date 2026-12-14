"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react";

import { type ContactFormState, submitContact } from "@/app/(public)/kontak/actions";
import { Button } from "@/components/ui/button";
import { LEAD_LIMITS, type LeadField } from "@/lib/validation/lead";
import { cn } from "@/lib/utils";

export type ServiceOption = { category: string; packages: { slug: string; name: string }[] };

const initialState: ContactFormState = { status: "idle" };

const inputClass =
  "mt-2 block w-full rounded-md border border-line bg-white px-4 py-3 text-charcoal placeholder:text-slate/70 transition-colors focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none aria-invalid:border-danger";

export function ContactForm({
  services,
  defaultService,
  whatsappHref,
}: {
  services: ServiceOption[];
  defaultService?: string;
  whatsappHref: string | null;
}) {
  const [state, action, pending] = useActionState(submitContact, initialState);

  if (state.status === "success") {
    return (
      <div role="status" className="rounded-lg border border-line bg-white p-10 text-center">
        <CheckCircle2 aria-hidden className="mx-auto size-12 text-success" strokeWidth={1.5} />
        <h2 className="mt-5 text-2xl text-navy-900">Terima kasih, pesan Anda sudah kami terima</h2>
        <p className="mx-auto mt-3 max-w-md text-slate">
          Tim kami akan menghubungi Anda pada jam kerja, biasanya dalam satu hari kerja.
        </p>
        {whatsappHref && (
          <p className="mt-6 text-sm text-slate">
            Perlu lebih cepat?{" "}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-navy-900 underline decoration-gold-500 underline-offset-4"
            >
              Chat WhatsApp
            </a>
          </p>
        )}
      </div>
    );
  }

  const v = state.values ?? {};
  const err = state.errors ?? {};
  const fieldProps = (name: LeadField) => ({
    id: `kontak-${name}`,
    name,
    "aria-invalid": err[name] ? true : undefined,
    "aria-describedby": err[name] ? `kontak-${name}-error` : undefined,
  });

  return (
    <form action={action} noValidate className="rounded-lg border border-line bg-white p-7 md:p-10">
      {state.status === "error" && state.message && (
        <div
          role="alert"
          className="mb-8 flex gap-3 rounded-md border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
        >
          <CircleAlert aria-hidden className="size-5 shrink-0" />
          {state.message}
        </div>
      )}

      {/* Honeypot anti-bot: tersembunyi dari pengguna & pembaca layar */}
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>
          Situs web
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Field label="Nama lengkap" name="name" error={err.name} required>
          <input
            {...fieldProps("name")}
            type="text"
            autoComplete="name"
            required
            maxLength={LEAD_LIMITS.name}
            defaultValue={v.name}
            className={inputClass}
          />
        </Field>
        <Field label="Nomor telepon / WhatsApp" name="phone" error={err.phone} required>
          <input
            {...fieldProps("phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            maxLength={LEAD_LIMITS.phone}
            placeholder="08xx xxxx xxxx"
            defaultValue={v.phone}
            className={inputClass}
          />
        </Field>
        <Field label="Email" name="email" error={err.email} hint="Opsional">
          <input
            {...fieldProps("email")}
            type="email"
            autoComplete="email"
            maxLength={LEAD_LIMITS.email}
            defaultValue={v.email}
            className={inputClass}
          />
        </Field>
        <Field
          label="Layanan yang diminati"
          name="serviceInterest"
          error={err.serviceInterest}
          hint="Opsional"
        >
          <select
            {...fieldProps("serviceInterest")}
            defaultValue={v.serviceInterest ?? defaultService ?? ""}
            className={inputClass}
          >
            <option value="">Belum tahu / lainnya</option>
            {services.map((group) => (
              <optgroup key={group.category} label={group.category}>
                {group.packages.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
      </div>

      <div className="mt-6">
        <Field label="Ceritakan kebutuhan Anda" name="message" error={err.message} required>
          <textarea
            {...fieldProps("message")}
            rows={5}
            required
            maxLength={LEAD_LIMITS.message}
            defaultValue={v.message}
            placeholder="Misalnya: saya ingin mendirikan PT untuk usaha kuliner di Banjarmasin."
            className={cn(inputClass, "resize-y")}
          />
        </Field>
      </div>

      <div className="mt-6">
        <label className="flex gap-3 text-sm leading-relaxed text-charcoal">
          <input
            {...fieldProps("consent")}
            type="checkbox"
            required
            defaultChecked={v.consent === "on"}
            className="mt-1 size-4 shrink-0 accent-navy-900"
          />
          <span>
            Saya setuju data di atas digunakan untuk menghubungi saya terkait layanan ini, sesuai{" "}
            <Link
              href="/kebijakan-privasi"
              className="font-medium text-navy-900 underline decoration-gold-500 underline-offset-4"
            >
              Kebijakan Privasi
            </Link>
            .
          </span>
        </label>
        {err.consent && <FieldError id="kontak-consent-error">{err.consent}</FieldError>}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Button type="submit" size="cta" disabled={pending}>
          {pending && <Loader2 aria-hidden className="animate-spin" />}
          {pending ? "Mengirim…" : "Kirim Pesan"}
        </Button>
        <p className="text-sm text-slate">Kami membalas pada jam kerja.</p>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  error,
  hint,
  required,
  children,
}: {
  label: string;
  name: LeadField;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={`kontak-${name}`} className="text-sm font-medium text-charcoal">
        {label}
        {required && (
          <span aria-hidden className="text-danger">
            {" "}
            *
          </span>
        )}
        {hint && <span className="ml-2 font-normal text-slate">({hint})</span>}
      </label>
      {children}
      {error && <FieldError id={`kontak-${name}-error`}>{error}</FieldError>}
    </div>
  );
}

function FieldError({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={id} className="mt-2 text-sm text-danger">
      {children}
    </p>
  );
}
