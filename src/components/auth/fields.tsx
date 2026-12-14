import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/validation/auth";

export function TextField({
  state,
  name,
  label,
  id = `auth-${name}`,
  ...input
}: {
  state: FormState;
  name: string;
  label: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const error = state.errors?.[name];
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-charcoal">
        {label}
      </label>
      <input
        {...input}
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        defaultValue={state.values?.[name]}
        className="mt-2 block w-full rounded-md border border-line bg-white px-4 py-3 text-charcoal transition-colors placeholder:text-slate focus:border-gold-500 focus:ring-3 focus:ring-gold-500/25 focus:outline-none aria-invalid:border-danger"
      />
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function FormNotice({ state }: { state: FormState }) {
  if (!state.message || state.status === "idle") return null;
  const ok = state.status === "success";
  const Icon = ok ? CheckCircle2 : CircleAlert;
  return (
    <div
      role={ok ? "status" : "alert"}
      className={
        ok
          ? "flex gap-3 rounded-md border border-success/30 bg-success/5 p-4 text-sm text-charcoal"
          : "flex gap-3 rounded-md border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
      }
    >
      <Icon aria-hidden className="size-5 shrink-0" />
      {state.message}
    </div>
  );
}

export function SubmitButton({
  pending,
  children,
}: {
  pending: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button type="submit" size="cta" className="w-full" disabled={pending}>
      {pending && <Loader2 aria-hidden className="animate-spin" />}
      {children}
    </Button>
  );
}
