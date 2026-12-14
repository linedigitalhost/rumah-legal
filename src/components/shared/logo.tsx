import Link from "next/link";

import { cn } from "@/lib/utils";

// Wordmark sementara sampai logo resmi tersedia (docs/DESIGN-SYSTEM.md §6).
export function Logo({
  tone = "dark",
  className,
}: {
  /** dark = untuk latar terang; light = untuk latar navy */
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="Rumah Legal Indonesia — ke beranda"
      className={cn("inline-flex flex-col leading-none", className)}
    >
      <span
        className={cn(
          "font-serif text-lg font-semibold tracking-[0.08em] md:text-xl",
          tone === "dark" ? "text-navy-900" : "text-white",
        )}
      >
        RUMAH LEGAL
      </span>
      <span
        className={cn(
          "mt-1.5 border-t pt-1.5 text-[0.6rem] font-semibold tracking-[0.42em]",
          tone === "dark" ? "border-gold-500 text-gold-700" : "border-gold-500 text-gold-300",
        )}
      >
        INDONESIA
      </span>
    </Link>
  );
}
