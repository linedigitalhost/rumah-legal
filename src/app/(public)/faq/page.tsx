import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Plus } from "lucide-react";

import { ConsultCta } from "@/components/public/consult-cta";
import { PageHero } from "@/components/public/page-hero";
import { SafeMarkdown } from "@/components/shared/safe-markdown";
import { listFaqs } from "@/server/services/content";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata } from "@/lib/seo";
import { stripMarkdown } from "@/lib/plain-text";
import { faqLd } from "@/lib/structured-data";

export const metadata: Metadata = pageMetadata({
  title: "Pertanyaan Umum (FAQ)",
  description:
    "Jawaban atas pertanyaan yang sering diajukan tentang layanan Rumah Legal Indonesia.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <>
      <PageHero
        eyebrow="FAQ"
        title="Pertanyaan yang sering diajukan"
        description="Belum menemukan jawabannya? Hubungi kami, dengan senang hati kami bantu."
        breadcrumbs={[{ label: "FAQ" }]}
      />
      <section className="section">
        <div className="container-page max-w-3xl">
          <Suspense
            fallback={
              <div className="h-96 animate-pulse rounded-lg border border-line bg-white/60" />
            }
          >
            <FaqList />
          </Suspense>
        </div>
      </section>
      <ConsultCta title="Masih ada pertanyaan?" />
    </>
  );
}

async function FaqList() {
  await connection();
  const faqs = await listFaqs();
  if (faqs.length === 0) {
    return <p className="text-slate">Daftar pertanyaan sedang disiapkan.</p>;
  }
  // <details> bawaan browser: bisa dibuka dengan keyboard dan tetap berfungsi tanpa JavaScript.
  return (
    <>
      <JsonLd data={faqLd(faqs.map((f) => ({ ...f, answer: stripMarkdown(f.answer) })))} />
      <div className="divide-y divide-line rounded-lg border border-line bg-white">
        {faqs.map((f) => (
          <details key={f.id} className="group p-6 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-6 rounded-sm text-lg font-medium text-navy-900 focus-visible:ring-3 focus-visible:ring-gold-500/50 focus-visible:outline-none">
              {f.question}
              <Plus
                aria-hidden
                className="mt-1 size-5 shrink-0 text-gold-700 transition-transform duration-300 group-open:rotate-45"
              />
            </summary>
            <SafeMarkdown text={f.answer} className="mt-4 space-y-3 leading-relaxed text-slate" />
          </details>
        ))}
      </div>
    </>
  );
}
