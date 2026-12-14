import { AlertTriangle, CheckCircle2, CircleAlert, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ServiceFormState } from "@/lib/validation/service";
import { cn } from "@/lib/utils";

export const fieldInputClass =
  "mt-1.5 block w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm text-charcoal transition-colors placeholder:text-slate focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none aria-invalid:border-danger";

export function ServiceNotice({ state }: { state: ServiceFormState }) {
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

export function SlugWarning({ publicPath }: { publicPath: string }) {
  return (
    <div className="mt-2 flex items-start gap-2.5 rounded-md border border-warning/30 bg-warning-soft p-3 text-xs leading-relaxed text-warning-text">
      <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
      <span>
        Mengubah slug akan mengganti alamat publik (<code className="font-mono">{publicPath}</code>)
        dan mematikan tautan lama. Pastikan hanya diubah bila benar-benar diperlukan.
      </span>
    </div>
  );
}

export function FieldShell({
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

export function SaveButton({
  pending,
  children,
  variant = "default",
}: {
  pending: boolean;
  children: React.ReactNode;
  variant?: "default" | "outline-navy" | "destructive";
}) {
  return (
    <Button type="submit" size="cta" variant={variant} disabled={pending}>
      {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
      {children}
    </Button>
  );
}
