import { serializeJsonLd } from "@/lib/seo";

/** Data terstruktur schema.org. Satu objek atau array objek. */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
