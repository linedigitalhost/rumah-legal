"use client";

import { Menu } from "lucide-react";
import { useState } from "react";

import { AdminNav } from "@/components/admin/admin-nav";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { AppRole } from "@/lib/roles";

export function AdminMobileNav({ role }: { role: AppRole }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Buka menu dashboard"
          className="text-ivory hover:bg-navy-800 hover:text-ivory lg:hidden"
        >
          <Menu aria-hidden className="size-6" />
        </Button>
      </SheetTrigger>
      {/* Tombol tutup bawaan mengikuti warna teks, jadi ikut terang di latar navy. */}
      <SheetContent side="left" className="w-[80%] bg-navy-900 p-3 text-ivory sm:max-w-xs">
        <SheetHeader className="px-3">
          <SheetTitle className="font-serif text-ivory">Dashboard</SheetTitle>
          <SheetDescription className="sr-only">Navigasi dashboard</SheetDescription>
        </SheetHeader>
        <AdminNav role={role} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
