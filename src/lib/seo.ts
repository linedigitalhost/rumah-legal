// Utilitas SEO yang aman dipakai di server maupun client.

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
  /\/$/,
  "",
);

/** "/layanan" → "https://rumahlegal.com/layanan" */
export function absoluteUrl(path = "/"): string {
  return `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Serialisasi JSON-LD yang aman disisipkan ke <script> (cegah penutupan tag / XSS). */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

const SITE_NAME = "Rumah Legal Indonesia";

/** Gambar pratinjau bersama (src/app/opengraph-image.tsx). */
const OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Rumah Legal Indonesia — Konsultan Hukum, Pajak, Bisnis & Properti, Banjarmasin",
};

/**
 * Metadata standar halaman: judul, deskripsi, URL kanonis, dan Open Graph.
 * (Open Graph di metadata halaman menggantikan milik layout, jadi diisi lengkap di sini.)
 */
export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  type = "website",
  publishedTime,
  modifiedTime,
  image,
}: {
  title: string;
  description: string;
  path: string;
  /** true = judul dipakai apa adanya, tanpa akhiran "| Rumah Legal Indonesia" */
  absoluteTitle?: boolean;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  image?: { url: string; alt: string };
}) {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  const ogImage = image ? { url: image.url, alt: image.alt } : OG_IMAGE;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      locale: "id_ID",
      siteName: SITE_NAME,
      url: path,
      title: fullTitle,
      description,
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: fullTitle,
      description,
      images: [ogImage.url],
    },
  };
}
