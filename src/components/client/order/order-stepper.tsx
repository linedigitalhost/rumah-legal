import Link from "next/link";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export type OrderWizardStep = "paket" | "formulir" | "dokumen" | "ringkasan";

const STEPS: { key: OrderWizardStep; num: number; label: string }[] = [
  { key: "paket", num: 1, label: "Pilih Paket" },
  { key: "formulir", num: 2, label: "Isi Formulir" },
  { key: "dokumen", num: 3, label: "Unggah Dokumen" },
  { key: "ringkasan", num: 4, label: "Ringkasan & Ajukan" },
];

export function OrderStepper({
  activeStep,
  orderId,
}: {
  activeStep: OrderWizardStep;
  orderId?: string;
}) {
  const activeIndex = STEPS.findIndex((s) => s.key === activeStep);

  return (
    <nav
      aria-label="Tahapan pengajuan order"
      className="rounded-lg border border-line bg-white p-4"
    >
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STEPS.map((step, idx) => {
          const isCurrent = step.key === activeStep;
          const isCompleted = idx < activeIndex;
          const href =
            orderId && step.key !== "paket"
              ? `/akun/order/baru?draf=${encodeURIComponent(orderId)}&langkah=${step.key}`
              : undefined;

          const content = (
            <div
              className={cn(
                "flex items-center gap-2.5 rounded-md border px-3 py-2 text-left text-xs transition-colors sm:text-sm",
                isCurrent
                  ? "border-navy-900 bg-navy-900 text-ivory"
                  : isCompleted
                    ? "border-gold-500/50 bg-ivory text-navy-900 hover:border-navy-700"
                    : orderId && step.key !== "paket"
                      ? "border-line bg-white text-charcoal hover:border-navy-700"
                      : "border-line bg-ivory/60 text-slate",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  isCurrent
                    ? "bg-gold-500 text-navy-900"
                    : isCompleted
                      ? "bg-success-soft text-success-text"
                      : "bg-navy-900/10 text-navy-900",
                )}
              >
                {isCompleted ? <Check className="size-3.5" /> : step.num}
              </span>
              <span className="leading-tight font-medium">{step.label}</span>
            </div>
          );

          return (
            <li key={step.key} aria-current={isCurrent ? "step" : undefined}>
              {href && !isCurrent ? <Link href={href}>{content}</Link> : content}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
