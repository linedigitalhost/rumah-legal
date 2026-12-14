// Objek schema.org untuk JSON-LD. Hanya data publik perusahaan (tanpa data pribadi).
import { absoluteUrl } from "@/lib/seo";
import { company, contact } from "@/lib/site";

export const ORGANIZATION_ID = absoluteUrl("/#organisasi");

export function organizationLd() {
  const { address } = company;
  return {
    "@context": "https://schema.org",
    "@type": ["LegalService", "ProfessionalService"],
    "@id": ORGANIZATION_ID,
    name: company.name,
    alternateName: "Rumah Legal Indonesia",
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icon.svg"),
    image: absoluteUrl("/opengraph-image"),
    description:
      "Konsultan hukum, pajak, bisnis, dan properti di Banjarmasin: pendirian badan usaha, perizinan OSS, merek, pelaporan pajak, dan legalitas properti.",
    address: {
      "@type": "PostalAddress",
      streetAddress: address.street,
      addressLocality: "Banjarmasin",
      addressRegion: address.province,
      addressCountry: "ID",
    },
    areaServed: [
      { "@type": "AdministrativeArea", name: "Kalimantan Selatan" },
      { "@type": "Country", name: "Indonesia" },
    ],
    ...(contact.phone ? { telephone: contact.phone } : {}),
    ...(contact.email ? { email: contact.email } : {}),
    knowsLanguage: "id",
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Rumah Legal Indonesia",
    url: absoluteUrl("/"),
    inLanguage: "id-ID",
    publisher: { "@id": ORGANIZATION_ID },
  };
}

export function breadcrumbLd(items: { href?: string; label: string }[], currentPath?: string) {
  const all = [{ href: "/", label: "Beranda" }, ...items];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((item, i) => {
      const href = item.href ?? (i === all.length - 1 ? currentPath : undefined);
      return {
        "@type": "ListItem",
        position: i + 1,
        name: item.label,
        ...(href ? { item: absoluteUrl(href) } : {}),
      };
    }),
  };
}

export function serviceLd(pkg: {
  name: string;
  summary: string;
  description: string | null;
  path: string;
  categoryName: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: pkg.name,
    serviceType: pkg.categoryName,
    description: pkg.description ?? pkg.summary,
    url: absoluteUrl(pkg.path),
    provider: { "@id": ORGANIZATION_ID },
    areaServed: { "@type": "Country", name: "Indonesia" },
  };
}

export function faqLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

export function articleLd(article: {
  title: string;
  description: string;
  path: string;
  imageUrl?: string | null;
  authorName: string;
  publishedAt?: Date | null;
  updatedAt: Date;
  categoryName?: string | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    url: absoluteUrl(article.path),
    image: absoluteUrl(article.imageUrl ?? "/opengraph-image"),
    inLanguage: "id-ID",
    ...(article.categoryName ? { articleSection: article.categoryName } : {}),
    ...(article.publishedAt ? { datePublished: article.publishedAt.toISOString() } : {}),
    dateModified: article.updatedAt.toISOString(),
    author: {
      "@type": "Person",
      name: article.authorName,
    },
    publisher: { "@id": ORGANIZATION_ID },
  };
}

export function propertyLd(property: {
  title: string;
  description: string;
  path: string;
  imageUrl?: string | null;
  price: string;
  city: string;
  district?: string | null;
  status: string;
}) {
  const availabilityMap: Record<string, string> = {
    AVAILABLE: "https://schema.org/InStock",
    RESERVED: "https://schema.org/LimitedAvailability",
    SOLD: "https://schema.org/SoldOut",
    RENTED: "https://schema.org/OutOfStock",
  };
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: property.title,
    description: property.description,
    url: absoluteUrl(property.path),
    image: absoluteUrl(property.imageUrl ?? "/opengraph-image"),
    // Privasi: tidak pernah mengekspos streetAddress atau koordinat tepat ke JSON-LD publik.
    address: {
      "@type": "PostalAddress",
      addressLocality: property.district ? `${property.district}, ${property.city}` : property.city,
      addressCountry: "ID",
    },
    offers: {
      "@type": "Offer",
      price: property.price,
      priceCurrency: "IDR",
      availability: availabilityMap[property.status] ?? "https://schema.org/InStock",
      seller: { "@id": ORGANIZATION_ID },
    },
  };
}
