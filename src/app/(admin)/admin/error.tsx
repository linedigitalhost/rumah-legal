"use client"; // error boundary wajib Client Component

import { Button } from "@/components/ui/button";

export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-line bg-white p-8">
      <h1 className="heading-section text-2xl text-navy-900">Data belum dapat dimuat</h1>
      <p className="mt-2 text-slate">Terjadi gangguan di sisi server. Silakan coba lagi.</p>
      <Button size="cta" className="mt-6" onClick={() => retry()}>
        Coba Lagi
      </Button>
    </div>
  );
}
