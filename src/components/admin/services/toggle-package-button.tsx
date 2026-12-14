"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { togglePackageActiveAction } from "@/app/(admin)/admin/layanan/actions";
import { Button } from "@/components/ui/button";
import { idleServiceForm } from "@/lib/validation/service";

export function TogglePackageButton({
  packageId,
  packageName,
  isActive,
}: {
  packageId: string;
  packageName: string;
  isActive: boolean;
}) {
  const [state, action, pending] = useActionState(
    togglePackageActiveAction.bind(null, packageId),
    idleServiceForm,
  );

  return (
    <form action={action} className="inline-flex flex-col items-end gap-1">
      <Button
        type="submit"
        size="sm"
        variant={isActive ? "outline" : "outline-navy"}
        disabled={pending}
        aria-label={isActive ? `Nonaktifkan paket ${packageName}` : `Aktifkan paket ${packageName}`}
      >
        {pending && <Loader2 aria-hidden className="size-3.5 animate-spin" />}
        {isActive ? "Nonaktifkan" : "Aktifkan"}
      </Button>
      {state.status === "error" && state.message && (
        <span role="alert" className="text-xs text-danger">
          {state.message}
        </span>
      )}
    </form>
  );
}
