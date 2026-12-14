"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { adminNav } from "@/components/admin/nav-config";
import type { AppRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

/** Wajib dibungkus <Suspense> karena memakai usePathname. */
export function AdminNav({ role, onNavigate }: { role: AppRole; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu dashboard">
      <ul className="space-y-1">
        {adminNav
          .filter((item) => item.roles.includes(role))
          .map(({ href, label, icon: Icon, ready }) => {
            // "/admin" hanya aktif pada dirinya sendiri, bukan pada semua sub-halaman.
            const active =
              href === "/admin"
                ? pathname === href
                : pathname === href || pathname.startsWith(`${href}/`);
            const base = "flex items-center gap-3 rounded-md border-l-2 px-3 py-2.5 text-sm";
            return (
              <li key={href}>
                {ready ? (
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      base,
                      "transition-colors",
                      active
                        ? "border-gold-500 bg-navy-800 font-medium text-ivory"
                        : "border-transparent text-navy-200 hover:bg-navy-800 hover:text-ivory",
                    )}
                  >
                    <Icon aria-hidden className="size-4" />
                    {label}
                  </Link>
                ) : (
                  <span className={cn(base, "border-transparent text-navy-300")}>
                    <Icon aria-hidden className="size-4" />
                    {label}
                    <span className="ml-auto rounded-full border border-navy-300/40 px-2 py-0.5 text-[11px]">
                      Segera
                    </span>
                  </span>
                )}
              </li>
            );
          })}
      </ul>
    </nav>
  );
}
