import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { absoluteUrl } from "@/lib/seo";
import { listPublishedArticleSlugsForSitemap } from "@/server/services/articles";
import { listCategories } from "@/server/services/catalog";
import { listPublishedPropertySlugsForSitemap } from "@/server/services/properties";

// Dibuat saat request (bukan saat build) karena daftar layanan, properti & artikel ada di database;
// data tetap di-cache oleh catalog.ts, articles.ts & properties.ts. Bila database bermasalah,
// halaman statis tetap dikembalikan agar sitemap tidak pernah kosong.

const staticPages: {
  path: string;
  priority: number;
  changeFrequency: "weekly" | "monthly" | "yearly";
}[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/layanan", priority: 0.9, changeFrequency: "weekly" },
  { path: "/properti", priority: 0.8, changeFrequency: "weekly" },
  { path: "/artikel", priority: 0.8, changeFrequency: "weekly" },
  { path: "/tentang", priority: 0.7, changeFrequency: "monthly" },
  { path: "/kontak", priority: 0.8, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
  { path: "/cek-status", priority: 0.5, changeFrequency: "monthly" },
  { path: "/kebijakan-privasi", priority: 0.2, changeFrequency: "yearly" },
  { path: "/syarat-ketentuan", priority: 0.2, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const entries: MetadataRoute.Sitemap = staticPages.map((p) => ({
    url: absoluteUrl(p.path),
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));

  try {
    const [categories, articles, properties] = await Promise.all([
      listCategories(),
      listPublishedArticleSlugsForSitemap(),
      listPublishedPropertySlugsForSitemap(),
    ]);
    for (const c of categories) {
      entries.push({
        url: absoluteUrl(`/layanan/${c.slug}`),
        changeFrequency: "monthly",
        priority: 0.8,
      });
      for (const p of c.packages) {
        entries.push({
          url: absoluteUrl(`/layanan/${c.slug}/${p.slug}`),
          changeFrequency: "monthly",
          priority: 0.7,
        });
      }
    }
    for (const a of articles) {
      entries.push({
        url: absoluteUrl(`/artikel/${a.slug}`),
        lastModified: a.updatedAt,
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }
    for (const prop of properties) {
      entries.push({
        url: absoluteUrl(`/properti/${prop.slug}`),
        lastModified: prop.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  } catch (error) {
    console.error("[sitemap] gagal membaca katalog/artikel/properti, hanya halaman statis:", error);
  }
  return entries;
}
