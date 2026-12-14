import Link from "next/link";

import { Button } from "@/components/ui/button";
import { whatsappUrl } from "@/lib/site";

/** Pita ajakan konsultasi di bawah halaman. */
export function ConsultCta({
  title = "Belum yakin layanan mana yang Anda perlukan?",
  description = "Ceritakan kebutuhan Anda. Tim kami akan membantu memilih langkah yang tepat sebelum pekerjaan dimulai.",
}: {
  title?: string;
  description?: string;
}) {
  const wa = whatsappUrl();
  return (
    <section className="bg-navy-900 text-navy-100">
      <div className="container-page flex flex-col items-start gap-8 py-16 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-3xl text-white">{title}</h2>
          <p className="mt-3 text-navy-200">{description}</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <Button asChild size="cta" variant="gold">
            <Link href="/kontak">Hubungi Kami</Link>
          </Button>
          {wa && (
            <Button asChild size="cta" variant="outline-light">
              <a href={wa} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
