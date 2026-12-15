import "server-only";

import { getMidtransEndpoints } from "@/lib/midtrans";

export type MidtransPublicConfig = {
  enabled: boolean;
  clientKey: string | null;
  snapJsUrl: string;
  isProduction: boolean;
};

export function getMidtransServerConfig() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() ?? "";
  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.trim() ?? "";
  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";
  const endpoints = getMidtransEndpoints(isProduction);
  const enabled = serverKey.length > 0 && clientKey.length > 0;

  return {
    enabled,
    serverKey,
    clientKey,
    isProduction,
    ...endpoints,
  };
}

export function getMidtransPublicConfig(): MidtransPublicConfig {
  const cfg = getMidtransServerConfig();
  return {
    enabled: cfg.enabled,
    clientKey: cfg.enabled ? cfg.clientKey : null,
    snapJsUrl: cfg.snapJsUrl,
    isProduction: cfg.isProduction,
  };
}
