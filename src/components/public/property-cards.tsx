import { ArrowRight, Building2, MapPin, Star } from "lucide-react";
import Link from "next/link";

import { publicImageUrl } from "@/lib/files";
import type { PropertyListingType, PropertyStatus, PropertyType } from "@/generated/prisma/client";
import {
  propertyListingTypeLabels,
  propertyStatusBadgeClasses,
  propertyStatusLabels,
  propertyTypeLabels,
} from "@/lib/labels";
import { formatRupiah } from "@/lib/money";
import { cn } from "@/lib/utils";

export type PublicPropertyCardItem = {
  id: string;
  slug: string;
  title: string;
  listingType: PropertyListingType;
  propertyType: PropertyType;
  status: PropertyStatus;
  price: string;
  pricePeriod: string | null;
  city: string;
  district: string | null;
  landAreaM2: number | null;
  buildingAreaM2: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  certificate: string | null;
  isFeatured: boolean;
  images: { id: string; fileId: string; alt: string | null }[];
};

export function PropertyCard({ property }: { property: PublicPropertyCardItem }) {
  const cover = property.images[0];
  const locationLabel = property.district
    ? `${property.district}, ${property.city}`
    : property.city;

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-line bg-white transition-colors duration-300 hover:border-gold-500">
      <Link
        href={`/properti/${property.slug}`}
        className="relative block aspect-16/10 overflow-hidden bg-navy-900"
      >
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={publicImageUrl(cover.fileId, "thumb")}
            alt={cover.alt ?? property.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-navy-900 to-navy-700 px-6 text-center">
            <Building2 aria-hidden className="size-8 text-gold-300" />
            <span className="mt-2 font-serif text-xs tracking-wider text-gold-300 uppercase">
              Rumah Legal Properti
            </span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="rounded bg-navy-900/90 px-2.5 py-1 text-xs font-medium text-ivory">
            {propertyListingTypeLabels[property.listingType]}
          </span>
          {property.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded bg-gold-500 px-2 py-1 text-xs font-semibold text-navy-900">
              <Star aria-hidden className="size-3 fill-current" />
              Unggulan
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="rounded-full bg-ivory px-2.5 py-0.5 font-medium text-navy-700">
            {propertyTypeLabels[property.propertyType]}
            {property.certificate ? ` · ${property.certificate}` : ""}
          </span>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 font-medium",
              propertyStatusBadgeClasses[property.status],
            )}
          >
            {propertyStatusLabels[property.status]}
          </span>
        </div>

        <h2 className="mt-3 font-serif text-xl leading-snug text-navy-900">
          <Link href={`/properti/${property.slug}`} className="hover:text-navy-700 hover:underline">
            {property.title}
          </Link>
        </h2>

        <p className="mt-2 text-lg font-semibold text-gold-700 tabular-nums">
          {formatRupiah(property.price)}
          {property.listingType === "RENT" && property.pricePeriod
            ? ` / ${property.pricePeriod}`
            : ""}
        </p>

        <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate">
          <MapPin aria-hidden className="size-4 shrink-0 text-gold-700" />
          <span>{locationLabel}</span>
        </p>

        {(property.landAreaM2 !== null ||
          property.buildingAreaM2 !== null ||
          property.bedrooms !== null) && (
          <dl className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-line/60 pt-3 text-xs text-slate tabular-nums">
            {property.landAreaM2 !== null && (
              <div>
                <dt className="inline">LT </dt>
                <dd className="inline font-medium text-charcoal">{property.landAreaM2} m²</dd>
              </div>
            )}
            {property.buildingAreaM2 !== null && (
              <div>
                <dt className="inline">LB </dt>
                <dd className="inline font-medium text-charcoal">{property.buildingAreaM2} m²</dd>
              </div>
            )}
            {property.bedrooms !== null && (
              <div>
                <dt className="inline">KT </dt>
                <dd className="inline font-medium text-charcoal">{property.bedrooms}</dd>
              </div>
            )}
            {property.bathrooms !== null && (
              <div>
                <dt className="inline">KM </dt>
                <dd className="inline font-medium text-charcoal">{property.bathrooms}</dd>
              </div>
            )}
          </dl>
        )}

        <div className="mt-5 flex-1 content-end border-t border-line/70 pt-4">
          <Link
            href={`/properti/${property.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-900 transition-colors group-hover:text-gold-700"
          >
            Lihat detail properti
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
