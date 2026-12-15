import "server-only";

import { getMidtransEndpoints } from "@/lib/midtrans";

// Hanya variabel tanpa awalan NEXT_PUBLIC_: nilai berawalan itu ditanam saat build,
// sedangkan image dibangun di GitHub tanpa kunci pembayaran.
export function getMidtransServerConfig() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";

  return {
    enabled: serverKey.length > 0,
    serverKey,
    isProduction,
    ...getMidtransEndpoints(isProduction),
  };
}
