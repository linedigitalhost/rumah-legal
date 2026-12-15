import "server-only";

import { getDuitkuEndpoints } from "@/lib/duitku";

// Hanya variabel tanpa awalan NEXT_PUBLIC_: nilai berawalan itu ditanam saat build,
// sedangkan image dibangun di GitHub tanpa kunci pembayaran.
export function getDuitkuConfig() {
  const merchantCode = process.env.DUITKU_MERCHANT_CODE?.trim() ?? "";
  const apiKey = process.env.DUITKU_API_KEY?.trim() ?? "";
  const isProduction = process.env.DUITKU_IS_PRODUCTION === "true";

  return {
    enabled: merchantCode.length > 0 && apiKey.length > 0,
    merchantCode,
    apiKey,
    isProduction,
    ...getDuitkuEndpoints(isProduction),
  };
}
