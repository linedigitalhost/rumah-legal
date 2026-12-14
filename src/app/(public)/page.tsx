// Halaman sementara sampai Beranda dibuat di task T1.1.
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { company } from "@/lib/site";

export default function Home() {
  return (
    <section className="flex-1 bg-navy-900 text-navy-100">
      <div className="container-page section">
        <span className="eyebrow text-gold-300">{company.tagline}</span>
        <h1 className="mt-4 max-w-3xl text-4xl text-white md:text-6xl">
          Urusan legal usaha Anda, <em className="text-gold-300">tertata dan tuntas</em>.
        </h1>
        <span className="my-6 gold-rule" />
        <p className="max-w-2xl text-lg text-navy-200">
          Website sedang dalam pembangunan. Untuk konsultasi, silakan hubungi kantor kami di
          Banjarmasin.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Button asChild size="cta" variant="gold">
            <Link href="/kontak">Mulai Konsultasi</Link>
          </Button>
          <Button asChild size="cta" variant="outline-light">
            <Link href="/layanan">Lihat Layanan</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
