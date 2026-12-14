import Link from "next/link";

import { SiteFooter } from "@/components/public/site-footer";
import { SiteHeader } from "@/components/public/site-header";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Halaman tidak ditemukan" };

// 404 untuk alamat yang tidak ada. Berada di luar grup (public), jadi header/footer dipasang di sini.
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="konten" className="flex flex-1 items-center">
        <div className="container-page section text-center">
          <p className="eyebrow">Galat 404</p>
          <h1 className="mt-4 text-4xl md:text-5xl">Halaman tidak ditemukan</h1>
          <span className="mx-auto my-6 gold-rule" />
          <p className="mx-auto max-w-lg text-slate">
            Halaman yang Anda cari belum tersedia atau sudah dipindahkan. Sebagian halaman masih
            dalam pembangunan.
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
      </main>
      <SiteFooter />
    </>
  );
}
