import type { Metadata } from "next";

import { ConsultCta } from "@/components/public/consult-cta";
import { PageHero } from "@/components/public/page-hero";
import { StatusLookupForm } from "@/components/public/status-lookup-form";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Cek Status Order",
  description:
    "Pantau perkembangan pengajuan layanan hukum, pajak, bisnis, atau properti Anda menggunakan kode order.",
  path: "/cek-status",
});

export default function CheckStatusPage() {
  return (
    <>
      <PageHero
        eyebrow="Layanan Klien"
        title="Cek Status Order"
        description="Masukkan kode order Anda untuk melihat tahapan proses terkini tanpa perlu masuk ke akun."
        breadcrumbs={[{ label: "Cek Status Order" }]}
      />
      <section className="section">
        <div className="container-page">
          <StatusLookupForm />
        </div>
      </section>
      <ConsultCta
        title="Butuh bantuan terkait order Anda?"
        description="Tim kami siap membantu menyampaikan perkembangan terbaru atau menjawab pertanyaan Anda pada jam kerja."
      />
    </>
  );
}
