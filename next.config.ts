import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build mandiri untuk image Docker kecil (ADR 0002)
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
