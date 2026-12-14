import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import { ContactForm } from "@/components/public/contact-form";
import { OfficeMap } from "@/components/public/office-map";
import { PageHero } from "@/components/public/page-hero";
import { company, contact, whatsappUrl } from "@/lib/site";
import { listCategories } from "@/server/services/catalog";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Kontak",
  description: `Hubungi ${company.name} di Banjarmasin untuk konsultasi hukum, pajak, bisnis, dan properti.`,
  path: "/kontak",
});

export default function ContactPage({ searchParams }: PageProps<"/kontak">) {
  const { address } = company;
  const fullAddress = `${address.street}, ${address.district}, ${address.city}, ${address.province}`;
  const wa = whatsappUrl();

  return (
    <>
      <PageHero
        eyebrow="Kontak"
        title="Ceritakan kebutuhan Anda"
        description="Isi formulir di bawah atau hubungi kami langsung. Tim kami akan membalas pada jam kerja."
        breadcrumbs={[{ label: "Kontak" }]}
      />

      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-[1.6fr_1fr]">
          <Suspense
            fallback={
              <div className="h-[40rem] animate-pulse rounded-lg border border-line bg-white/60" />
            }
          >
            <FormWithServices searchParams={searchParams} whatsappHref={wa} />
          </Suspense>

          <aside className="space-y-8">
            <div>
              <h2 className="text-2xl text-navy-900">Hubungi langsung</h2>
              <span className="my-4 gold-rule" />
            </div>
            <ul className="space-y-6">
              {wa && (
                <ContactItem icon={MessageCircle} label="WhatsApp">
                  <a
                    href={wa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-navy-900 hover:text-gold-700"
                  >
                    Chat sekarang
                  </a>
                </ContactItem>
              )}
              {contact.phone && (
                <ContactItem icon={Phone} label="Telepon">
                  <a
                    href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
                    className="font-medium text-navy-900 hover:text-gold-700"
                  >
                    {contact.phone}
                  </a>
                </ContactItem>
              )}
              {contact.email && (
                <ContactItem icon={Mail} label="Email">
                  <a
                    href={`mailto:${contact.email}`}
                    className="font-medium break-all text-navy-900 hover:text-gold-700"
                  >
                    {contact.email}
                  </a>
                </ContactItem>
              )}
              <ContactItem icon={MapPin} label="Kantor">
                <address className="text-charcoal not-italic">{fullAddress}</address>
              </ContactItem>
              <ContactItem icon={Clock} label="Jam operasional">
                <span className="text-charcoal">{company.hours}</span>
              </ContactItem>
            </ul>
          </aside>
        </div>
      </section>

      <section className="pb-[clamp(4rem,8vw,7rem)]" aria-labelledby="lokasi-heading">
        <div className="container-page">
          <h2 id="lokasi-heading" className="text-2xl text-navy-900">
            Lokasi kantor
          </h2>
          <span className="my-4 gold-rule" />
          <OfficeMap query={`${address.street}, ${address.city}`} address={fullAddress} />
        </div>
      </section>
    </>
  );
}

async function FormWithServices({
  searchParams,
  whatsappHref,
}: {
  searchParams: PageProps<"/kontak">["searchParams"];
  whatsappHref: string | null;
}) {
  await connection();
  const [categories, params] = await Promise.all([listCategories(), searchParams]);
  const services = categories
    .filter((c) => c.packages.length > 0)
    .map((c) => ({ category: c.name, packages: c.packages }));
  const requested = typeof params.layanan === "string" ? params.layanan : undefined;
  const defaultService = services.some((g) => g.packages.some((p) => p.slug === requested))
    ? requested
    : undefined;

  return (
    <ContactForm services={services} defaultService={defaultService} whatsappHref={whatsappHref} />
  );
}

function ContactItem({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean; strokeWidth?: number }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-gold-300 text-gold-700">
        <Icon aria-hidden className="size-4" strokeWidth={1.5} />
      </span>
      <div>
        <p className="text-sm text-slate">{label}</p>
        <div className="mt-0.5">{children}</div>
      </div>
    </li>
  );
}
