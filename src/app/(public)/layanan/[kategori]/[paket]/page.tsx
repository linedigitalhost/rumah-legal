import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CheckCircle2, Circle, Clock, FileText, MessageCircle } from "lucide-react";

import { ConsultCta } from "@/components/public/consult-cta";
import { PageHero } from "@/components/public/page-hero";
import { Paragraphs } from "@/components/shared/paragraphs";
import { Button } from "@/components/ui/button";
import { packagePriceLabel } from "@/lib/money";
import { whatsappUrl } from "@/lib/site";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata } from "@/lib/seo";
import { serviceLd } from "@/lib/structured-data";
import { getPackage } from "@/server/services/catalog";

type Props = PageProps<"/layanan/[kategori]/[paket]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { kategori, paket } = await params;
  const pkg = await getPackage(kategori, paket);
  if (!pkg) notFound();
  return pageMetadata({
    title: `${pkg.name} — ${pkg.category.name}`,
    description: pkg.description ?? pkg.summary,
    path: `/layanan/${pkg.category.slug}/${pkg.slug}`,
  });
}

export default function PackagePage({ params }: Props) {
  return (
    <>
      <Suspense fallback={<PackageSkeleton />}>
        <PackageContent params={params} />
      </Suspense>
      <ConsultCta
        title="Siap memulai?"
        description="Kami akan memeriksa kebutuhan dan dokumen Anda, lalu mengirim penawaran tertulis sebelum pekerjaan dimulai."
      />
    </>
  );
}

async function PackageContent({ params }: { params: Props["params"] }) {
  await connection();
  const { kategori, paket } = await params;
  const pkg = await getPackage(kategori, paket);
  if (!pkg) notFound();

  const price = packagePriceLabel(pkg.priceFrom);
  const wa = whatsappUrl(
    `Halo Rumah Legal Indonesia, saya ingin berkonsultasi tentang layanan ${pkg.name}.`,
  );
  const required = pkg.requirements.filter((r) => r.isRequired);
  const optional = pkg.requirements.filter((r) => !r.isRequired);

  return (
    <>
      <JsonLd
        data={serviceLd({
          name: pkg.name,
          summary: pkg.summary,
          description: pkg.description,
          path: `/layanan/${pkg.category.slug}/${pkg.slug}`,
          categoryName: pkg.category.name,
        })}
      />
      <PageHero
        eyebrow={pkg.category.name}
        title={pkg.name}
        description={pkg.summary}
        breadcrumbs={[
          { href: "/layanan", label: "Layanan" },
          { href: `/layanan/${pkg.category.slug}`, label: pkg.category.name },
          { label: pkg.name },
        ]}
      />
      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-[2fr_1fr]">
          <div>
            {pkg.description && (
              <Paragraphs
                text={pkg.description}
                className="mb-12 space-y-4 text-lg leading-relaxed text-charcoal"
              />
            )}
            <h2 className="text-2xl text-navy-900">Dokumen yang perlu disiapkan</h2>
            <p className="mt-2 text-slate">
              Siapkan pindaian yang jelas (PDF, JPG, atau PNG). Kami akan memberi tahu bila ada
              dokumen tambahan.
            </p>
            {pkg.requirements.length === 0 ? (
              <p className="mt-6 text-slate">Tidak ada dokumen khusus.</p>
            ) : (
              <ul className="mt-6 divide-y divide-line rounded-lg border border-line bg-white">
                {[...required, ...optional].map((r) => (
                  <li key={r.label} className="flex gap-4 p-5">
                    {r.isRequired ? (
                      <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-gold-700" />
                    ) : (
                      <Circle aria-hidden className="mt-0.5 size-5 shrink-0 text-slate" />
                    )}
                    <div>
                      <p className="font-medium text-charcoal">
                        {r.label}
                        {!r.isRequired && (
                          <span className="ml-2 text-sm font-normal text-slate">(bila ada)</span>
                        )}
                      </p>
                      {r.description && <p className="mt-1 text-sm text-slate">{r.description}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-lg border border-line bg-white p-7 shadow-sm">
              <span className="block h-px w-12 bg-gold-500" />
              <dl className="mt-5 space-y-5">
                <div>
                  <dt className="text-sm text-slate">{price.prefix ?? "Biaya"}</dt>
                  <dd className="mt-1 font-heading text-2xl text-navy-900">{price.value}</dd>
                  {pkg.priceNote && <dd className="mt-1 text-sm text-slate">{pkg.priceNote}</dd>}
                </div>
                {pkg.estimatedDays && (
                  <div>
                    <dt className="flex items-center gap-1.5 text-sm text-slate">
                      <Clock aria-hidden className="size-4 text-gold-700" /> Perkiraan waktu
                    </dt>
                    <dd className="mt-1 text-charcoal">{pkg.estimatedDays}</dd>
                  </div>
                )}
                <div>
                  <dt className="flex items-center gap-1.5 text-sm text-slate">
                    <FileText aria-hidden className="size-4 text-gold-700" /> Dokumen
                  </dt>
                  <dd className="mt-1 text-charcoal">
                    {required.length} wajib
                    {optional.length > 0 && `, ${optional.length} pendukung`}
                  </dd>
                </div>
              </dl>
              <div className="mt-7 flex flex-col gap-3">
                <Button asChild size="cta">
                  <Link
                    prefetch={false}
                    href={`/akun/order/baru?paket=${encodeURIComponent(pkg.slug)}`}
                  >
                    Ajukan Order
                  </Link>
                </Button>
                <Button asChild size="cta" variant="outline-navy">
                  <Link href={`/kontak?layanan=${encodeURIComponent(pkg.slug)}`}>
                    Konsultasikan Layanan Ini
                  </Link>
                </Button>
                {wa && (
                  <Button asChild size="cta" variant="outline-navy">
                    <a href={wa} target="_blank" rel="noopener noreferrer">
                      <MessageCircle aria-hidden /> Tanya via WhatsApp
                    </a>
                  </Button>
                )}
              </div>
              <p className="mt-5 text-xs leading-relaxed text-slate">
                Setelah konsultasi, kami kirim penawaran tertulis dan daftar dokumen final sebelum
                pekerjaan dimulai.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

function PackageSkeleton() {
  return (
    <section className="border-b border-line bg-sand">
      <div className="container-page py-14 md:py-20" aria-busy="true">
        <span className="sr-only">Memuat layanan…</span>
        <div className="h-4 w-56 animate-pulse rounded bg-line" />
        <div className="mt-8 h-12 w-2/3 animate-pulse rounded bg-line" />
        <div className="mt-6 h-5 w-1/2 animate-pulse rounded bg-line" />
      </div>
    </section>
  );
}
