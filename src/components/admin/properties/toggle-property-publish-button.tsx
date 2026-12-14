"use client";

import { useState, useTransition } from "react";

import { togglePropertyPublishAction } from "@/app/(admin)/admin/properti/actions";
import { Button } from "@/components/ui/button";

export function TogglePropertyPublishButton({
  propertyId,
  isPublished,
}: {
  propertyId: string;
  isPublished: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <Button
        type="button"
        variant={isPublished ? "outline-navy" : "default"}
        size="sm"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const res = await togglePropertyPublishAction(propertyId, !isPublished);
            if (!res.ok) setError(res.message ?? "Gagal mengubah status.");
          });
        }}
      >
        {isPublished ? "Tarik ke Draf" : "Terbitkan"}
      </Button>
      {error && (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      )}
    </div>
  );
}
