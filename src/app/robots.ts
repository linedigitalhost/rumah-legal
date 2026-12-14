import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Area login & API tidak untuk diindeks (tetap dilindungi sesi di server).
      disallow: ["/admin", "/akun", "/api/", "/masuk", "/daftar"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
