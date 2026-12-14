import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";

import { HeaderShell } from "./header-shell";
import { MobileNav, MobileNavFallback } from "./mobile-nav";
import { ActiveNavLinks, NavLinksView } from "./nav-links";

export function SiteHeader() {
  return (
    <HeaderShell>
      <div className="container-page flex h-[76px] items-center justify-between gap-6">
        <Logo />

        <nav aria-label="Menu utama" className="hidden lg:block">
          <Suspense fallback={<NavLinksView pathname={null} />}>
            <ActiveNavLinks />
          </Suspense>
        </nav>

        <div className="flex items-center gap-2">
          <Button asChild size="cta" className="hidden sm:inline-flex">
            <Link href="/kontak">Konsultasi</Link>
          </Button>
          <Suspense fallback={<MobileNavFallback />}>
            <MobileNav />
          </Suspense>
        </div>
      </div>
    </HeaderShell>
  );
}
