// Halaman sementara sampai Beranda dibuat di task T1.1.
// Gunanya memastikan token warna, font, dan komponen shadcn tersambung.
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="flex-1 bg-navy-900 text-navy-100">
        <div className="container-page section">
          <span className="eyebrow text-gold-300">Konsultan Hukum · Pajak · Bisnis · Properti</span>
          <h1 className="mt-4 max-w-3xl text-4xl text-white md:text-6xl">Rumah Legal Indonesia</h1>
          <span className="my-6 gold-rule" />
          <p className="max-w-2xl text-lg text-navy-200">
            Website sedang dalam pembangunan. Untuk konsultasi, silakan hubungi kantor kami di
            Banjarmasin.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Button size="lg" className="bg-gold-500 text-navy-900 hover:bg-gold-400">
              Hubungi Kami
            </Button>
          </div>
        </div>
      </section>
      <footer className="bg-navy-950 py-6 text-center text-sm text-navy-300">
        PT Rumah Legal Indonesia · SK AHU-0098439.AH.01.01.Tahun 2026
      </footer>
    </main>
  );
}
