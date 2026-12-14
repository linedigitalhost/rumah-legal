import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  ArrowRight,
  BadgeCheck,
  FileSignature,
  Handshake,
  Layers,
  MapPin,
  MessagesSquare,
  Quote,
  ReceiptText,
  ShieldCheck,
  Star,
} from "lucide-react";

import { publicImageUrl } from "@/lib/files";
import { ConsultCta } from "@/components/public/consult-cta";
import { SectionHeading } from "@/components/public/section-heading";
import { CardGridSkeleton, CategoryCard, PackageCard } from "@/components/public/service-cards";
import { Button } from "@/components/ui/button";
import { company } from "@/lib/site";
import { listCategories, listFeaturedPackages } from "@/server/services/catalog";
import { listTestimonials } from "@/server/services/content";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata } from "@/lib/seo";
import { organizationLd, websiteLd } from "@/lib/structured-data";

export const metadata: Metadata = pageMetadata({
  title: "Rumah Legal Indonesia — Konsultan Hukum, Pajak, Bisnis & Properti",
  description:
    "PT Rumah Legal Indonesia di Banjarmasin: pendirian PT/CV, perizinan OSS, merek, konsultasi pajak dan bisnis, serta legalitas properti. Biaya jelas sebelum pekerjaan dimulai.",
  path: "/",
  absoluteTitle: true,
});

export default function HomePage() {
  return (
    <>
      <JsonLd data={[organizationLd(), websiteLd()]} />
      <Hero />
      <ServicesSection />
      <WhyUsSection />
      <ProcessSection />
      <Suspense fallback={null}>
        <FeaturedPackages />
      </Suspense>
      <Suspense fallback={null}>
        <Testimonials />
      </Suspense>
      <ConsultCta
        title="Mulai dengan satu percakapan"
        description="Konsultasi awal untuk memetakan kebutuhan Anda. Penawaran tertulis kami kirim sebelum pekerjaan dimulai."
      />
    </>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-navy-900 text-navy-100">
      {/* ornamen garis emas halus */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 right-[18%] h-full w-px bg-gradient-to-b from-transparent via-gold-500/25 to-transparent" />
        <div className="absolute top-[30%] -right-24 size-[28rem] rounded-full border border-gold-500/10" />
      </div>
      <div className="relative container-page grid items-center gap-14 py-20 md:py-28 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <span className="eyebrow text-gold-300">{company.tagline}</span>
          <h1 className="mt-5 text-4xl leading-[1.1] text-white md:text-6xl">
            Urusan legal usaha Anda, <em className="text-gold-300">tertata dan tuntas</em>.
          </h1>
          <span className="my-7 gold-rule" />
          <p className="max-w-xl text-lg leading-relaxed text-navy-200">
            Kami mendampingi pelaku usaha dan keluarga di Kalimantan Selatan — dari pendirian badan
            usaha dan perizinan, kepatuhan pajak, hingga transaksi properti — dengan proses yang
            jelas dan biaya yang disepakati di awal.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Button asChild size="cta" variant="gold">
              <Link href="/kontak">Konsultasi Sekarang</Link>
            </Button>
            <Button asChild size="cta" variant="outline-light">
              <Link href="/layanan">Lihat Layanan</Link>
            </Button>
          </div>
        </div>

        <aside
          aria-label="Legalitas perusahaan"
          className="rounded-lg border border-gold-500/30 bg-navy-800/60 p-8 backdrop-blur-sm"
        >
          <div className="flex items-center gap-3">
            <BadgeCheck aria-hidden className="size-6 text-gold-300" strokeWidth={1.5} />
            <span className="eyebrow text-gold-300">Badan usaha resmi</span>
          </div>
          <p className="mt-5 font-heading text-2xl text-white">{company.name}</p>
          <dl className="mt-6 space-y-4 text-sm">
            <div>
              <dt className="text-navy-300">Pengesahan Kementerian Hukum</dt>
              <dd className="mt-1 font-medium text-navy-50">{company.legal.skAhu}</dd>
            </div>
            <div>
              <dt className="text-navy-300">Kedudukan</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-navy-50">
                <MapPin aria-hidden className="size-4 text-gold-300" />
                {company.address.city}, {company.address.province}
              </dd>
            </div>
          </dl>
          <Link
            href="/tentang"
            className="mt-7 inline-flex items-center gap-2 text-sm text-gold-300 transition-colors hover:text-gold-200"
          >
            Tentang perusahaan <ArrowRight aria-hidden className="size-4" />
          </Link>
        </aside>
      </div>
    </section>
  );
}

function ServicesSection() {
  return (
    <section className="section" aria-labelledby="layanan-heading">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            id="layanan-heading"
            eyebrow="Layanan Kami"
            title="Empat bidang, satu mitra"
            description="Sesuai bidang usaha yang tercatat dalam akta pendirian kami."
          />
          <Link
            href="/layanan"
            className="mb-2 inline-flex items-center gap-2 text-sm font-medium text-navy-900 hover:text-gold-700"
          >
            Semua layanan <ArrowRight aria-hidden className="size-4 text-gold-700" />
          </Link>
        </div>
        <Suspense fallback={<CardGridSkeleton className="mt-12 lg:grid-cols-4" />}>
          <CategoryList />
        </Suspense>
      </div>
    </section>
  );
}

async function CategoryList() {
  await connection();
  const categories = await listCategories();
  if (categories.length === 0) return null;
  return (
    <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {categories.map((c) => (
        <CategoryCard key={c.slug} {...c} packages={[]} />
      ))}
    </div>
  );
}

const reasons = [
  {
    icon: ShieldCheck,
    title: "Resmi dan bertanggung jawab",
    text: "Perseroan terbatas yang disahkan Kementerian Hukum. Akta dibuat oleh notaris dan PPAT rekanan sesuai kewenangannya.",
  },
  {
    icon: ReceiptText,
    title: "Biaya jelas di awal",
    text: "Penawaran tertulis sebelum pekerjaan dimulai, termasuk rincian biaya negara (PNBP) bila ada. Tanpa biaya tersembunyi.",
  },
  {
    icon: Layers,
    title: "Satu pintu",
    text: "Legalitas, pajak, bisnis, dan properti saling berkaitan. Kami menanganinya bersama agar tidak ada yang terlewat.",
  },
  {
    icon: MapPin,
    title: "Dekat dan mudah ditemui",
    text: "Kantor di Banjarmasin untuk bertemu langsung, dengan proses daring untuk klien di seluruh Indonesia.",
  },
];

function WhyUsSection() {
  return (
    <section className="border-y border-line bg-sand section" aria-labelledby="keunggulan-heading">
      <div className="container-page grid gap-14 lg:grid-cols-[1fr_1.6fr]">
        <SectionHeading
          id="keunggulan-heading"
          eyebrow="Mengapa Kami"
          title="Tenang, karena urusannya ditangani dengan cermat"
          description="Kami percaya urusan hukum tidak harus rumit. Yang dibutuhkan adalah proses yang jelas, komunikasi yang terbuka, dan ketelitian."
        />
        <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2">
          {reasons.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <Icon aria-hidden className="size-7 text-gold-700" strokeWidth={1.5} />
              <h3 className="mt-4 text-xl text-navy-900">{title}</h3>
              <p className="mt-2 leading-relaxed text-slate">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const steps = [
  {
    icon: MessagesSquare,
    title: "Konsultasi",
    text: "Ceritakan kebutuhan Anda lewat telepon, WhatsApp, atau datang ke kantor.",
  },
  {
    icon: FileSignature,
    title: "Penawaran & dokumen",
    text: "Kami kirim penawaran tertulis dan daftar dokumen yang perlu disiapkan.",
  },
  {
    icon: Handshake,
    title: "Proses",
    text: "Kami mengurus seluruh tahapan dan mengabarkan perkembangannya kepada Anda.",
  },
  {
    icon: BadgeCheck,
    title: "Selesai",
    text: "Dokumen hasil diserahkan beserta penjelasan kewajiban lanjutan Anda.",
  },
];

function ProcessSection() {
  return (
    <section className="section" aria-labelledby="alur-heading">
      <div className="container-page">
        <SectionHeading
          id="alur-heading"
          align="center"
          eyebrow="Alur Kerja"
          title="Empat langkah yang jelas"
          description="Anda selalu tahu apa yang sedang dikerjakan dan apa langkah berikutnya."
        />
        <ol className="relative mt-16 grid gap-10 md:grid-cols-4 md:gap-6">
          <span
            aria-hidden
            className="absolute top-7 right-[12.5%] left-[12.5%] hidden h-px bg-gold-300 md:block"
          />
          {steps.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="relative text-center">
              <span className="relative mx-auto flex size-14 items-center justify-center rounded-full border border-gold-300 bg-ivory text-gold-700">
                <Icon aria-hidden className="size-6" strokeWidth={1.5} />
              </span>
              <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-gold-700">
                LANGKAH {i + 1}
              </p>
              <h3 className="mt-2 text-xl text-navy-900">{title}</h3>
              <p className="mx-auto mt-2 max-w-60 text-[0.95rem] leading-relaxed text-slate">
                {text}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

async function FeaturedPackages() {
  await connection();
  const packages = await listFeaturedPackages();
  if (packages.length === 0) return null;
  return (
    <section className="border-t border-line bg-white section" aria-labelledby="populer-heading">
      <div className="container-page">
        <SectionHeading
          id="populer-heading"
          eyebrow="Paling Sering Dipilih"
          title="Layanan populer"
        />
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {packages.slice(0, 6).map((p) => (
            <PackageCard
              key={p.slug}
              href={`/layanan/${p.category.slug}/${p.slug}`}
              categoryName={p.category.name}
              {...p}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

async function Testimonials() {
  await connection();
  const testimonials = await listTestimonials(3);
  // Tidak ada testimoni karangan: bagian ini muncul setelah admin menambahkan testimoni asli.
  if (testimonials.length === 0) return null;
  return (
    <section className="border-t border-line bg-sand section" aria-labelledby="testimoni-heading">
      <div className="container-page">
        <SectionHeading
          id="testimoni-heading"
          align="center"
          eyebrow="Testimoni"
          title="Kata klien kami"
        />
        <div className="mt-14 flex flex-wrap justify-center gap-6">
          {testimonials.map((t) => (
            <figure
              key={t.id}
              className="flex w-full flex-col rounded-lg border border-line bg-white p-8 md:w-[calc((100%-3rem)/3)]"
            >
              <Quote aria-hidden className="size-7 text-gold-700" strokeWidth={1.5} />
              {t.rating && (
                <div
                  className="mt-4 flex gap-0.5"
                  role="img"
                  aria-label={`Penilaian ${t.rating} dari 5`}
                >
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      aria-hidden
                      className={
                        i < t.rating! ? "size-4 fill-gold-500 text-gold-700" : "size-4 text-line"
                      }
                    />
                  ))}
                </div>
              )}
              <blockquote className="mt-4 leading-relaxed text-charcoal">“{t.quote}”</blockquote>
              <figcaption className="mt-auto flex items-center gap-3 pt-6">
                {t.photoId && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={publicImageUrl(t.photoId, "thumb")}
                    loading="lazy"
                    alt={t.clientName}
                    className="size-11 shrink-0 rounded-full border border-gold-300 object-cover"
                  />
                )}
                <div>
                  <span className="block font-medium text-navy-900">{t.clientName}</span>
                  {t.clientRole && <span className="text-sm text-slate">{t.clientRole}</span>}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
