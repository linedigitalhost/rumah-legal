"use client";

import { useActionState, useState } from "react";
import { CircleAlert, Loader2, Send, XCircle } from "lucide-react";

import { cancelClientOrderAction, resubmitOrderAction } from "@/app/(client)/akun/order/actions";
import { Button } from "@/components/ui/button";
import { idleOrderFormState } from "@/lib/validation/order-form";

export function ResubmitOrderForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(
    resubmitOrderAction.bind(null, orderId),
    idleOrderFormState,
  );

  return (
    <form action={action} className="space-y-3">
      {state.status === "error" && state.message && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft p-3.5 text-sm text-danger"
        >
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      )}
      <Button type="submit" size="cta" variant="gold" disabled={pending}>
        {pending ? <Loader2 aria-hidden className="animate-spin" /> : <Send aria-hidden />}
        Kirim Perbaikan ke Verifikasi
      </Button>
    </form>
  );
}

export function CancelOrderForm({ orderId }: { orderId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(
    cancelClientOrderAction.bind(null, orderId),
    idleOrderFormState,
  );

  if (!confirming) {
    return (
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => setConfirming(true)}
        className="border-danger/40 text-danger hover:bg-danger-soft hover:text-danger"
      >
        <XCircle aria-hidden /> Batalkan Order
      </Button>
    );
  }

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <Button
        type="submit"
        size="sm"
        disabled={pending}
        className="bg-danger text-white hover:bg-danger/90"
      >
        {pending && <Loader2 aria-hidden className="animate-spin" />}
        Ya, Batalkan Order
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() => setConfirming(false)}
      >
        Batal
      </Button>
      {state.status === "error" && state.message && (
        <span role="alert" className="w-full text-xs text-danger">
          {state.message}
        </span>
      )}
    </form>
  );
}
