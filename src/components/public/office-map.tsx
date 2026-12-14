"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";

// Peta Google dimuat hanya setelah pengunjung menekan tombol: tidak ada cookie/permintaan
// ke pihak ketiga sebelum ada persetujuan (UU PDP). Tanpa API key (mode embed publik).
export function OfficeMap({ query, address }: { query: string; address: string }) {
  const [show, setShow] = useState(false);
  const embed = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
  const open = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-sand">
      {show ? (
        <iframe
          title={`Peta lokasi kantor: ${address}`}
          src={embed}
          className="block aspect-[4/3] w-full md:aspect-[16/9]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        <div className="flex min-h-72 flex-col items-center justify-center gap-4 p-8 text-center">
          <MapPin aria-hidden className="size-10 text-gold-700" strokeWidth={1.5} />
          <p className="max-w-sm text-sm text-slate">
            Peta disediakan oleh Google. Dengan menampilkannya, Google dapat menerima data teknis
            perangkat Anda.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="outline-navy" onClick={() => setShow(true)}>
              Tampilkan peta
            </Button>
            <Button asChild variant="ghost">
              <a href={open} target="_blank" rel="noopener noreferrer">
                Buka di Google Maps
              </a>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
