"use client";

import { type ComponentProps, useState } from "react";

import { UPLOAD_HARD_LIMIT_MB, uploadLimitBytes } from "@/lib/files";

const LIMIT = uploadLimitBytes(undefined);
const MESSAGE = `Ukuran file maksimal ${UPLOAD_HARD_LIMIT_MB} MB.`;

/**
 * Input file yang menahan pengiriman bila file terlalu besar. Body server action dibatasi
 * (next.config.ts), jadi tanpa ini file besar membuat halaman galat tanpa penjelasan.
 * Batas sebenarnya tetap diperiksa di server.
 */
export function FileSizeInput({ onChange, ...props }: Omit<ComponentProps<"input">, "type">) {
  const [tooLarge, setTooLarge] = useState(false);

  return (
    <>
      <input
        {...props}
        type="file"
        aria-invalid={tooLarge || undefined}
        onChange={(event) => {
          const file = event.target.files?.[0];
          const over = Boolean(file && file.size > LIMIT);
          event.target.setCustomValidity(over ? MESSAGE : "");
          setTooLarge(over);
          if (!over) {
            onChange?.(event);
          }
        }}
      />
      {tooLarge && (
        <p role="alert" className="mt-1.5 text-xs text-danger">
          {MESSAGE}
        </p>
      )}
    </>
  );
}
