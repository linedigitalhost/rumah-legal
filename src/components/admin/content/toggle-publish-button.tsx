"use client";

import { useState, useTransition } from "react";

import { toggleArticlePublishAction } from "@/app/(admin)/admin/konten/actions";
import { Button } from "@/components/ui/button";

export function TogglePublishButton({
  articleId,
  isPublished,
}: {
  articleId: string;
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
            const res = await toggleArticlePublishAction(articleId, !isPublished);
            if (!res.ok) setError(res.message ?? "Gagal mengubah status.");
          });
        }}
      >
        {isPublished ? "Kembalikan ke Draf" : "Terbitkan"}
      </Button>
      {error && (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      )}
    </div>
  );
}
