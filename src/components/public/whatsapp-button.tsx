import { MessageCircle } from "lucide-react";

import { whatsappUrl } from "@/lib/site";

// Tombol WhatsApp melayang (docs/DESIGN-SYSTEM.md): navy berbingkai emas, bukan hijau WA,
// agar selaras dengan merek. Tidak tampil bila nomor belum diatur.
export function WhatsAppButton() {
  const href = whatsappUrl();
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat WhatsApp dengan Rumah Legal Indonesia"
      className="group fixed right-5 bottom-5 z-40 flex items-center gap-3 md:right-8 md:bottom-8"
    >
      <span
        aria-hidden
        className="pointer-events-none hidden translate-x-2 rounded-md bg-white px-3 py-2 text-sm font-medium text-navy-900 opacity-0 shadow-card transition duration-300 ease-[var(--ease-elegant)] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 md:block"
      >
        Chat WhatsApp
      </span>
      <span className="grid size-14 place-items-center rounded-full border border-gold-500 bg-navy-900 text-white shadow-raised transition-transform duration-300 ease-[var(--ease-elegant)] group-hover:-translate-y-0.5">
        <MessageCircle aria-hidden className="size-6" />
      </span>
    </a>
  );
}
