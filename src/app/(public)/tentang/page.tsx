import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  ArrowRight,
  Clock,
  Compass,
  FileCheck2,
  Landmark,
  MapPin,
  Scale,
  Target,
} from "lucide-react";

import { publicImageUrl } from "@/lib/files";
import { ConsultCta } from "@/components/public/consult-cta";
import { PageHero } from "@/components/public/page-hero";
import { SectionHeading } from "@/components/public/section-heading";
import { company } from "@/lib/site";
import { listTeamMembers } from "@/server/services/content";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Tentang Kami",
  description: `Profil, visi-misi, dan legalitas ${company.name} — perseroan terbatas berkedudukan di Banjarmasin, disahkan dengan SK ${company.legal.skAhu}.`,
  path: "/tentang",
});

// Visi & misi: RANCANGAN — menunggu konfirmasi pemilik (docs/PROGRESS.md, Pertanyaan Terbuka).
const vision =
  "Menjadi mitra legal dan konsultan usaha yang paling dipercaya di Kalimantan Selatan, yang membuat urusan hukum terasa jelas dan dapat dijangkau.";
const missions = [
  "Memberikan layanan hukum, pajak, bisnis, dan properti yang akurat, tepat waktu, dan sesuai peraturan.",
  "Menjelaskan setiap proses dan biaya secara terbuka sebelum pekerjaan dimulai.",
  "Membantu pelaku usaha kecil dan menengah memiliki legalitas yang tertib agar dapat tumbuh dengan tenang.",
  "Menjaga kerahasiaan dan keamanan data klien sesuai Undang-Undang Pelindungan Data Pribadi.",
];

const values = [
  { title: "Integritas", text: "Kami hanya menjanjikan apa yang dapat kami pertanggungjawabkan." },
  { title: "Ketelitian", text: "Setiap dokumen diperiksa dengan cermat sebelum diajukan." },
  { title: "Keterbukaan", text: "Proses, waktu, dan biaya kami sampaikan dengan jelas." },
  {
    title: "Kerahasiaan",
    text: "Data dan dokumen klien dijaga dan hanya dipakai untuk keperluannya.",
  },
];

export default function AboutPage() {
  const { legal, address } = company;
  return (
    <>
      <PageHero
        eyebrow="Tentang Kami"
        title="Mitra yang menata urusan legal Anda dengan cermat"
        description={`${company.name} adalah perseroan terbatas yang berkedudukan di Kota Banjarmasin, melayani konsultasi hukum, pajak, bisnis, dan properti.`}
        breadcrumbs={[{ label: "Tentang Kami" }]}
      />

      {/* Profil */}
      <section className="section" aria-labelledby="profil-heading">
        <div className="container-page grid gap-14 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <SectionHeading id="profil-heading" eyebrow="Profil" title="Siapa kami" />
            <div className="space-y-4 text-lg leading-relaxed text-charcoal">
              <p>
                Rumah Legal Indonesia didirikan untuk menjawab kebutuhan yang sering kami temui:
                pelaku usaha ingin legalitasnya tertib, pajaknya patuh, dan asetnya aman, tetapi
                tidak tahu harus mulai dari mana atau kepada siapa bertanya.
              </p>
              <p>
                Kami menggabungkan layanan legal & perizinan, konsultasi pajak, konsultasi bisnis,
                serta properti dalam satu pintu. Akta dibuat oleh notaris dan PPAT rekanan sesuai
                kewenangannya; kami mendampingi Anda di setiap tahapnya.
              </p>
            </div>
          </div>
          <dl className="h-fit divide-y divide-line rounded-lg border border-line bg-white">
            {[
              { icon: Landmark, label: "Nama badan usaha", value: company.name },
              { icon: Scale, label: "Bentuk", value: "Perseroan Terbatas (PT)" },
              { icon: MapPin, label: "Kedudukan", value: `${address.city}, ${address.province}` },
              { icon: Clock, label: "Didirikan", value: legal.deedDate },
            ].map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="grid grid-cols-[1.25rem_1fr] items-start gap-x-4 gap-y-0.5 p-5"
              >
                <Icon
                  aria-hidden
                  className="row-span-2 mt-0.5 size-5 text-gold-700"
                  strokeWidth={1.5}
                />
                <dt className="col-start-2 text-sm text-slate">{label}</dt>
                <dd className="col-start-2 font-medium text-charcoal">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Visi & Misi */}
      <section className="border-y border-line bg-sand section" aria-labelledby="visi-heading">
        <div className="container-page grid gap-14 lg:grid-cols-2">
          <div>
            <Compass aria-hidden className="size-8 text-gold-700" strokeWidth={1.5} />
            <h2 id="visi-heading" className="mt-4 text-3xl text-navy-900">
              Visi
            </h2>
            <span className="my-5 gold-rule" />
            <p className="font-heading text-2xl leading-snug text-navy-900 italic">“{vision}”</p>
          </div>
          <div>
            <Target aria-hidden className="size-8 text-gold-700" strokeWidth={1.5} />
            <h2 className="mt-4 text-3xl text-navy-900">Misi</h2>
            <span className="my-5 gold-rule" />
            <ol className="space-y-4">
              {missions.map((m, i) => (
                <li key={m} className="flex gap-4 leading-relaxed text-charcoal">
                  <span className="font-heading text-lg text-gold-800">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {m}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Nilai */}
      <section className="section" aria-labelledby="nilai-heading">
        <div className="container-page">
          <SectionHeading
            id="nilai-heading"
            align="center"
            eyebrow="Nilai Kami"
            title="Cara kami bekerja"
          />
          <div className="mt-12 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v) => (
              <div key={v.title} className="bg-white p-8">
                <span className="block h-px w-8 bg-gold-500" />
                <h3 className="mt-5 text-xl text-navy-900">{v.title}</h3>
                <p className="mt-2 leading-relaxed text-slate">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Legalitas */}
      <section
        id="legalitas"
        className="scroll-mt-24 bg-navy-900 section text-navy-100"
        aria-labelledby="legalitas-heading"
      >
        <div className="container-page">
          <SectionHeading
            id="legalitas-heading"
            tone="light"
            eyebrow="Legalitas"
            title="Badan usaha resmi"
            description="Dokumen pendirian kami dapat ditunjukkan kepada klien yang membutuhkan verifikasi."
          />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            <LegalCard
              label="Akta Pendirian"
              value={`Nomor ${legal.deedNumber}`}
              note={`Tanggal ${legal.deedDate}`}
            />
            <LegalCard
              label="Pengesahan Kementerian Hukum"
              value={legal.skAhu}
              note={`Tanggal ${legal.skAhuDate}`}
            />
            <LegalCard
              label="Nomor Induk Berusaha (NIB)"
              value={legal.nib ?? "Dalam proses"}
              note={legal.nib ? "Terdaftar di OSS" : "Akan dicantumkan setelah terbit"}
            />
          </div>

          <h3 className="mt-16 text-2xl text-white">Bidang usaha (KBLI)</h3>
          <div className="mt-6 overflow-x-auto rounded-lg border border-navy-700">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <caption className="sr-only">Bidang usaha sesuai akta pendirian</caption>
              <thead className="bg-navy-800 text-gold-300">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    KBLI
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Kegiatan
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Layanan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-700">
                {company.businessFields.map((f) => (
                  <tr key={f.kbli}>
                    <td className="px-5 py-3 font-medium text-white tabular-nums">{f.kbli}</td>
                    <td className="px-5 py-3 text-navy-100">{f.name}</td>
                    <td className="px-5 py-3 text-navy-200">{f.service}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <Suspense fallback={null}>
        <Team />
      </Suspense>

      {/* Kantor */}
      <section className="section" aria-labelledby="kantor-heading">
        <div className="container-page grid gap-10 md:grid-cols-2 md:items-end">
          <SectionHeading
            id="kantor-heading"
            eyebrow="Kantor"
            title="Kunjungi kami di Banjarmasin"
          />
          <div className="space-y-4 text-charcoal">
            <p className="flex gap-3">
              <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-gold-700" />
              <span>
                {address.street}, {address.district}, {address.city}, {address.province}
              </span>
            </p>
            <p className="flex gap-3">
              <Clock aria-hidden className="mt-0.5 size-5 shrink-0 text-gold-700" />
              {company.hours}
            </p>
            <Link
              href="/kontak"
              className="inline-flex items-center gap-2 font-medium text-navy-900 hover:text-gold-700"
            >
              Petunjuk arah & kontak <ArrowRight aria-hidden className="size-4 text-gold-700" />
            </Link>
          </div>
        </div>
      </section>

      <ConsultCta />
    </>
  );
}

function LegalCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-lg border border-navy-700 p-7">
      <FileCheck2 aria-hidden className="size-6 text-gold-300" strokeWidth={1.5} />
      <p className="mt-5 text-sm text-navy-300">{label}</p>
      <p className="mt-1 text-lg font-medium break-words text-white tabular-nums">{value}</p>
      <p className="mt-2 text-sm text-navy-300">{note}</p>
    </div>
  );
}

async function Team() {
  await connection();
  const members = await listTeamMembers();
  // Tidak ada tim karangan: bagian ini muncul setelah admin menambahkan anggota tim.
  if (members.length === 0) return null;
  return (
    <section className="border-b border-line section" aria-labelledby="tim-heading">
      <div className="container-page">
        <SectionHeading id="tim-heading" eyebrow="Tim" title="Orang-orang di balik layanan kami" />
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((m) => (
            <li key={m.id} className="rounded-lg border border-line bg-white p-7">
              {m.photoId ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={publicImageUrl(m.photoId, "thumb")}
                  loading="lazy"
                  alt={m.name}
                  className="size-16 rounded-full border border-gold-300 object-cover"
                />
              ) : (
                <span
                  aria-hidden
                  className="flex size-16 items-center justify-center rounded-full border border-gold-300 font-heading text-xl text-gold-700"
                >
                  {initials(m.name)}
                </span>
              )}
              <p className="mt-5 text-xl text-navy-900">{m.name}</p>
              <p className="text-sm text-gold-700">{m.position}</p>
              {m.bio && <p className="mt-3 leading-relaxed text-slate">{m.bio}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}
