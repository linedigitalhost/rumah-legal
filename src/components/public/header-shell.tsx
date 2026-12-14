"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

// Header lengket: transparan di atas halaman, putih + bayangan tipis saat di-scroll.
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,box-shadow,border-color] duration-500 ease-[var(--ease-elegant)]",
        scrolled
          ? "border-line bg-white/95 shadow-card backdrop-blur"
          : "border-transparent bg-ivory",
      )}
    >
      {children}
    </header>
  );
}
