import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const isHttpsDeployment =
  process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ||
  process.env.BETTER_AUTH_URL?.startsWith("https://");
const midtransEnabled = Boolean(process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.trim());
const midtransOrigin =
  process.env.MIDTRANS_IS_PRODUCTION === "true"
    ? "https://app.midtrans.com"
    : "https://app.sandbox.midtrans.com";

const cspDirectives = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${midtransEnabled ? ` ${midtransOrigin}` : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self'${midtransEnabled ? ` ${midtransOrigin} https://api.sandbox.midtrans.com https://api.midtrans.com` : ""}`,
  // Peta Google hanya dimuat setelah pengunjung menekan tombol "Tampilkan peta".
  `frame-src 'self' https://www.google.com${midtransEnabled ? ` ${midtransOrigin}` : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isHttpsDeployment ? ["upgrade-insecure-requests"] : []),
];

const securityHeaders = [
  { key: "Content-Security-Policy", value: cspDirectives.join("; ") },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Build mandiri untuk image Docker kecil (ADR 0002)
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Unggah dokumen (maks. 10 MB, lib/files.ts) lewat server action; sisakan ruang untuk
    // bungkus multipart. Proxy menahan body sebesar ini untuk /akun dan /admin.
    serverActions: { bodySizeLimit: "11mb" },
    proxyClientMaxBodySize: "11mb",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/api/auth/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/api/invoices/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      {
        source: "/akun/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
};

export default nextConfig;
