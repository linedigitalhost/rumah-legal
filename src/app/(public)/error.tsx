"use client"; // error boundary wajib Client Component

import Link from "next/link";

import { Button } from "@/components/ui/button";

// Ditampilkan bila halaman publik gagal dimuat (mis. database sedang tidak terjangkau).
// Detail error tidak ditampilkan ke pengunjung; kode referensi cocok dengan log server.
export default function PublicError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <div className="container-page section text-center">
      <p className="eyebrow">Gangguan sementara</p>
      <h1 className="mt-4 text-4xl md:text-5xl">Halaman belum dapat dimuat</h1>
      <span className="mx-auto my-6 gold-rule" />
      <p className="mx-auto max-w-lg text-slate">
        Terjadi gangguan di sisi kami. Silakan coba lagi beberapa saat lagi, atau hubungi kami
        langsung.
      </p>
      {digest && <p className="mt-3 text-xs text-slate">Kode referensi: {digest}</p>}
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Button size="cta" onClick={() => retry()}>
          Coba Lagi
        </Button>
        <Button asChild size="cta" variant="outline-navy">
          <Link href="/kontak">Hubungi Kami</Link>
        </Button>
      </div>
    </div>
  );
}
