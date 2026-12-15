import Link from "next/link";
import { ArrowRight, Briefcase, Building2, Clock, Receipt, Scale, Star } from "lucide-react";

import { packagePriceLabel } from "@/lib/money";
import { cn } from "@/lib/utils";

const icons = {
  scale: Scale,
  receipt: Receipt,
  briefcase: Briefcase,
  building: Building2,
} as const;

export function ServiceIcon({ name, className }: { name: string | null; className?: string }) {
  const Icon = (name && icons[name as keyof typeof icons]) || Scale;
  return <Icon aria-hidden strokeWidth={1.5} className={cn("size-6", className)} />;
}

type CategoryCardProps = {
  slug: string;
  name: string;
  summary: string;
  icon: string | null;
  packages: { slug: string; name: string }[];
  headingAs?: "h2" | "h3";
};

export function CategoryCard({
  slug,
  name,
  summary,
  icon,
  packages,
  headingAs = "h3",
}: CategoryCardProps) {
  const Heading = headingAs;
  return (
    <Link
      href={`/layanan/${slug}`}
      className="group relative flex flex-col rounded-lg border border-line bg-white p-8 transition-all duration-500 ease-[var(--ease-elegant)] hover:-translate-y-0.5 hover:border-gold-300 hover:shadow-lg focus-visible:ring-3 focus-visible:ring-gold-500/50 focus-visible:outline-none"
    >
      <span className="absolute inset-x-8 top-0 h-px origin-left scale-x-0 bg-gold-500 transition-transform duration-500 group-hover:scale-x-100" />
      <span className="flex size-12 items-center justify-center rounded-full border border-gold-300 text-gold-700">
        <ServiceIcon name={icon} />
      </span>
      <Heading className="mt-6 text-2xl text-navy-900">{name}</Heading>
      <p className="mt-3 leading-relaxed text-slate">{summary}</p>
      {packages.length > 0 && (
        <ul className="mt-5 space-y-1.5 text-sm text-charcoal">
          {packages.slice(0, 4).map((p) => (
            <li key={p.slug} className="flex gap-2">
              <span aria-hidden className="mt-2 h-px w-3 shrink-0 bg-gold-500" />
              {p.name}
            </li>
          ))}
          {packages.length > 4 && (
            <li className="pl-5 text-slate">+{packages.length - 4} layanan lain</li>
          )}
        </ul>
      )}
      <span className="mt-auto inline-flex items-center gap-2 pt-8 text-sm font-medium text-navy-900">
        Lihat layanan
        <ArrowRight
          aria-hidden
          className="size-4 text-gold-700 transition-transform group-hover:translate-x-1"
        />
      </span>
    </Link>
  );
}

type PackageCardProps = {
  href: string;
  name: string;
  summary: string;
  priceFrom: number;
  estimatedDays: string | null;
  isFeatured?: boolean;
  categoryName?: string;
};

export function PackageCard({
  href,
  name,
  summary,
  priceFrom,
  estimatedDays,
  isFeatured,
  categoryName,
}: PackageCardProps) {
  const price = packagePriceLabel(priceFrom);
  return (
    <Link
      href={href}
      className="group flex flex-col rounded-lg border border-line bg-white p-7 transition-all duration-500 ease-[var(--ease-elegant)] hover:border-gold-300 hover:shadow-md focus-visible:ring-3 focus-visible:ring-gold-500/50 focus-visible:outline-none"
    >
      <div className="flex items-start justify-between gap-4">
        {categoryName ? <span className="eyebrow text-[0.68rem]">{categoryName}</span> : <span />}
        {isFeatured && (
          <span className="inline-flex items-center gap-1 rounded-full bg-gold-50 px-2.5 py-0.5 text-xs font-medium text-gold-800">
            <Star aria-hidden className="size-3" /> Populer
          </span>
        )}
      </div>
      <h3 className="mt-3 text-xl text-navy-900">{name}</h3>
      <p className="mt-2 text-[0.95rem] leading-relaxed text-slate">{summary}</p>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-line pt-5 [&:not(:first-child)]:mt-6">
        <div>
          {price.prefix && <span className="block text-xs text-slate">{price.prefix}</span>}
          <span className="font-medium text-navy-900">{price.value}</span>
        </div>
        {estimatedDays && (
          <span className="inline-flex items-center gap-1.5 text-xs text-slate">
            <Clock aria-hidden className="size-3.5 text-gold-700" />
            {estimatedDays}
          </span>
        )}
      </div>
    </Link>
  );
}

/** Kerangka saat data katalog dimuat (fallback <Suspense>). */
export function CardGridSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid gap-6 md:grid-cols-2", className)} aria-busy="true">
      <span className="sr-only">Memuat layanan…</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-64 animate-pulse rounded-lg border border-line bg-white/60" />
      ))}
    </div>
  );
}
