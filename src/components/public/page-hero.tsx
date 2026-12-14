import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { JsonLd } from "@/components/shared/json-ld";
import { breadcrumbLd } from "@/lib/structured-data";

export type Crumb = { href?: string; label: string };

/** Kepala halaman dalam (bukan beranda): remah roti, label kecil, judul, ringkasan. */
export function PageHero({
  eyebrow,
  title,
  description,
  breadcrumbs,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  breadcrumbs?: Crumb[];
  children?: React.ReactNode;
}) {
  return (
    <section className="border-b border-line bg-sand">
      <div className="container-page py-14 md:py-20">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <>
            <Breadcrumbs items={breadcrumbs} />
            <JsonLd data={breadcrumbLd(breadcrumbs)} />
          </>
        )}
        {eyebrow && <span className="mt-8 block eyebrow text-gold-800">{eyebrow}</span>}
        <h1 className="mt-3 max-w-3xl text-4xl text-navy-900 md:text-5xl">{title}</h1>
        <span className="my-6 gold-rule" />
        {description && (
          <p className="max-w-2xl text-lg leading-relaxed text-slate">{description}</p>
        )}
        {children}
      </div>
    </section>
  );
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const all: Crumb[] = [{ href: "/", label: "Beranda" }, ...items];
  return (
    <nav aria-label="Remah roti">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-slate">
        {all.map((item, i) => {
          const last = i === all.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
              {item.href && !last ? (
                <Link href={item.href} className="transition-colors hover:text-navy-900">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className="text-charcoal">
                  {item.label}
                </span>
              )}
              {!last && <ChevronRight aria-hidden className="size-3.5 text-gold-700" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
