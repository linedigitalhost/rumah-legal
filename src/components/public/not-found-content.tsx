import Link from "next/link";

import { Button } from "@/components/ui/button";

export function NotFoundContent() {
  return (
    <div className="container-page section text-center">
      <p className="eyebrow">Galat 404</p>
      <h1 className="mt-4 text-4xl md:text-5xl">Halaman tidak ditemukan</h1>
      <span className="mx-auto my-6 gold-rule" />
      <p className="mx-auto max-w-lg text-slate">
        Halaman yang Anda cari tidak tersedia atau sudah dipindahkan. Silakan kembali ke beranda
        atau hubungi kami.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Button asChild size="cta">
          <Link href="/">Kembali ke Beranda</Link>
        </Button>
        <Button asChild size="cta" variant="outline-navy">
          <Link href="/kontak">Hubungi Kami</Link>
        </Button>
      </div>
    </div>
  );
}
