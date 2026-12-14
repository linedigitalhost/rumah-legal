"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { company, isActivePath, mainNav } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Menu mobile (laci dari kanan). Wajib dibungkus <Suspense> karena memakai usePathname. */
export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label="Buka menu" className="lg:hidden">
          <Menu aria-hidden className="size-6 text-navy-900" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[85%] bg-ivory p-0 sm:max-w-sm">
        <SheetHeader className="border-b border-line px-6 py-5">
          <SheetTitle asChild>
            <div onClick={() => setOpen(false)}>
              <Logo />
            </div>
          </SheetTitle>
          <SheetDescription className="sr-only">Navigasi utama situs</SheetDescription>
        </SheetHeader>
        <nav aria-label="Menu utama" className="px-3 py-4">
          <ul className="flex flex-col">
            {mainNav.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center border-l-2 px-4 py-3 text-base transition-colors",
                      active
                        ? "border-gold-500 bg-white font-medium text-navy-900"
                        : "border-transparent text-charcoal hover:bg-white",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="mt-auto border-t border-line px-6 py-6">
          <Button asChild size="cta" className="w-full">
            <Link href="/kontak" onClick={() => setOpen(false)}>
              Konsultasi Sekarang
            </Link>
          </Button>
          <p className="mt-4 text-center text-xs text-slate">{company.hours}</p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Fallback static shell: tombol menu tanpa fungsi sampai komponen interaktif dimuat. */
export function MobileNavFallback() {
  return (
    <Button variant="ghost" size="icon-lg" aria-label="Buka menu" className="lg:hidden" disabled>
      <Menu aria-hidden className="size-6 text-navy-900" />
    </Button>
  );
}
