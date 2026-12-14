"use client";

import Link from "next/link";
import { useState } from "react";
import { CircleAlert, Clock, Loader2, Lock, Search } from "lucide-react";

import { checkPublicOrderStatusAction } from "@/app/(public)/cek-status/actions";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import { orderStatusBadgeClasses, orderStatusLabels } from "@/lib/labels";
import { ORDER_CODE_EXAMPLE } from "@/lib/order-code";
import { cn } from "@/lib/utils";
import { idleStatusLookupState } from "@/lib/validation/order-status-lookup";

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

export function StatusLookupForm() {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    checkPublicOrderStatusAction,
    idleStatusLookupState,
  );
  const [code, setCode] = useState(state.code ?? "");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <form
        action={action}
        onSubmit={onSubmit}
        noValidate
        className="space-y-4 rounded-lg border border-line bg-white p-6 shadow-sm sm:p-8"
      >
        <div>
          <label htmlFor="cek-status-code" className="block text-sm font-medium text-charcoal">
            Kode Order
          </label>
          <p className="mt-1 text-xs text-slate">
            Masukkan kode order yang Anda terima saat mengajukan layanan (contoh:{" "}
            {ORDER_CODE_EXAMPLE}).
          </p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              id="cek-status-code"
              name="code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={ORDER_CODE_EXAMPLE}
              required
              autoComplete="off"
              className="block w-full rounded-md border border-line bg-white px-3.5 py-2.5 font-mono text-sm text-charcoal uppercase placeholder:font-sans placeholder:text-slate placeholder:normal-case focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none"
            />
            <Button type="submit" size="cta" disabled={pending}>
              {pending ? <Loader2 aria-hidden className="animate-spin" /> : <Search aria-hidden />}
              Cek Status
            </Button>
          </div>
        </div>

        {(state.status === "error" || state.status === "not_found") && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
          >
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>{state.message}</span>
          </div>
        )}
      </form>

      {state.status === "found" && (
        <section
          aria-live="polite"
          aria-labelledby="public-status-heading"
          className="space-y-5 rounded-lg border border-line bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
            <div>
              <p className="font-mono text-xs font-semibold text-navy-900">{state.result.code}</p>
              <h2 id="public-status-heading" className="mt-1 text-xl text-navy-900">
                {state.result.packageName}
              </h2>
            </div>
            <span
              className={cn(
                "rounded px-3 py-1 text-xs font-medium",
                orderStatusBadgeClasses[state.result.status],
              )}
            >
              {orderStatusLabels[state.result.status]}
            </span>
          </div>

          <dl className="grid gap-3 text-xs text-slate sm:grid-cols-2 sm:text-sm">
            {state.result.submittedAt && (
              <div>
                <dt>Tanggal Pengajuan</dt>
                <dd className="mt-0.5 font-medium text-charcoal">
                  {dateFormat.format(new Date(state.result.submittedAt))} WITA
                </dd>
              </div>
            )}
            <div>
              <dt>Pembaruan Terakhir</dt>
              <dd className="mt-0.5 font-medium text-charcoal">
                {dateFormat.format(new Date(state.result.updatedAt))} WITA
              </dd>
            </div>
          </dl>

          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-medium text-navy-900">
              <Clock aria-hidden className="size-4 text-gold-700" />
              Tahapan Progres
            </h3>
            <ol className="relative space-y-3 border-l border-line pl-4">
              {state.result.milestones.map((m, idx) => {
                const isLast = idx === state.result.milestones.length - 1;
                return (
                  <li
                    key={`${m.status}-${m.at}`}
                    className="relative flex flex-wrap items-center gap-2 text-xs"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-1 -left-[1.28rem] size-2.5 rounded-full",
                        isLast ? "bg-gold-500" : "bg-navy-700",
                      )}
                    />
                    <span
                      className={cn(
                        "rounded px-2 py-0.5 font-medium",
                        orderStatusBadgeClasses[m.status],
                      )}
                    >
                      {orderStatusLabels[m.status]}
                    </span>
                    <span className="text-slate">{dateFormat.format(new Date(m.at))} WITA</span>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="flex flex-col gap-3 rounded-md border border-line bg-ivory/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-slate">
              <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-navy-700" />
              <span>
                Demi privasi data Anda, rincian formulir, catatan tim, dan dokumen hasil hanya
                tersedia setelah masuk ke akun klien.
              </span>
            </p>
            <Button asChild size="sm" variant="outline-navy" className="shrink-0">
              <Link href={`/masuk?next=${encodeURIComponent(`/akun/order/${state.result.code}`)}`}>
                Masuk ke Portal Klien
              </Link>
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
