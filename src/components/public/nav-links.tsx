"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { isActivePath, mainNav } from "@/lib/site";
import { cn } from "@/lib/utils";

// Tampilan menu desktop. `pathname = null` dipakai sebagai fallback Suspense
// (static shell) — menu tetap tampil, hanya tanpa penanda aktif.
export function NavLinksView({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex items-center gap-8 text-[0.92rem]">
      {mainNav.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative py-2 transition-colors duration-300 hover:text-navy-900",
                "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-gold-500 after:transition-transform after:duration-500 after:ease-[var(--ease-elegant)]",
                active
                  ? "font-medium text-navy-900 after:scale-x-100"
                  : "text-charcoal/80 after:scale-x-0 hover:after:scale-x-100",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Wajib dibungkus <Suspense> (usePathname di Next 16 + Cache Components). */
export function ActiveNavLinks() {
  return <NavLinksView pathname={usePathname()} />;
}
