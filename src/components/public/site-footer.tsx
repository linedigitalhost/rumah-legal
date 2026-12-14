import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/shared/logo";
import { company, contact, legalNav, mainNav, serviceNav } from "@/lib/site";

function FooterHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-5 font-sans text-xs font-semibold tracking-[0.16em] text-gold-300 uppercase">
      {children}
    </h2>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="transition-colors duration-300 hover:text-white">
      {children}
    </Link>
  );
}

export function SiteFooter() {
  const { address } = company;

  return (
    <footer className="border-t border-gold-500/40 bg-navy-900 text-[0.92rem] text-navy-200">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo tone="light" />
          <p className="mt-6 max-w-xs leading-relaxed">
            Mitra legal, pajak, bisnis, dan properti untuk pelaku usaha dan keluarga di Kalimantan
            Selatan dan seluruh Indonesia.
          </p>
        </div>

        <nav aria-label="Layanan">
          <FooterHeading>Layanan</FooterHeading>
          <ul className="space-y-3">
            {serviceNav.map((item) => (
              <li key={item.href}>
                <FooterLink href={item.href}>{item.label}</FooterLink>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Perusahaan">
          <FooterHeading>Perusahaan</FooterHeading>
          <ul className="space-y-3">
            {mainNav
              .filter((item) => item.href !== "/" && item.href !== "/layanan")
              .map((item) => (
                <li key={item.href}>
                  <FooterLink href={item.href}>{item.label}</FooterLink>
                </li>
              ))}
            <li>
              <FooterLink href="/faq">FAQ</FooterLink>
            </li>
            <li>
              <FooterLink href="/cek-status">Cek Status Order</FooterLink>
            </li>
            <li>
              <FooterLink href="/masuk">Masuk</FooterLink>
            </li>
          </ul>
        </nav>

        <div>
          <FooterHeading>Kantor</FooterHeading>
          <address className="space-y-4 not-italic">
            <p className="flex gap-3">
              <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-500" />
              <span>
                {address.street}, {address.district}, {address.city}, {address.province}
              </span>
            </p>
            {contact.phone && (
              <p className="flex gap-3">
                <Phone aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-500" />
                <a
                  href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
                  className="hover:text-white"
                >
                  {contact.phone}
                </a>
              </p>
            )}
            {contact.email && (
              <p className="flex gap-3">
                <Mail aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-500" />
                <a href={`mailto:${contact.email}`} className="hover:text-white">
                  {contact.email}
                </a>
              </p>
            )}
            <p className="flex gap-3">
              <Clock aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-500" />
              <span>{company.hours}</span>
            </p>
          </address>
        </div>
      </div>

      <div className="border-t border-navy-700">
        <div className="container-page flex flex-col gap-4 py-6 text-xs text-navy-300 md:flex-row md:items-center md:justify-between">
          <p>
            {company.name} · Disahkan Kementerian Hukum, SK {company.legal.skAhu}
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {legalNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-block py-1.5 transition-colors duration-300 hover:text-white"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
