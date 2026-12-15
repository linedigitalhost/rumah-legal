import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const MIDTRANS_SANDBOX_ORIGIN = "https://app.sandbox.midtrans.com";
export const MIDTRANS_PRODUCTION_ORIGIN = "https://app.midtrans.com";

export function getMidtransEndpoints(isProduction: boolean) {
  const origin = isProduction ? MIDTRANS_PRODUCTION_ORIGIN : MIDTRANS_SANDBOX_ORIGIN;
  return {
    origin,
    snapApiUrl: `${origin}/snap/v1/transactions`,
    snapJsUrl: `${origin}/snap/snap.js`,
  };
}

/**
 * Mengonversi nomor invoice `INV/RLI/YYYY/MM/NNNN` menjadi `order_id` unik Midtrans
 * dengan panjang di bawah batas 50 karakter (`INV-RLI-YYYY-MM-NNNN-<token>`).
 */
export function buildMidtransOrderId(invoiceNumber: string, attemptToken: string): string {
  const slug = invoiceNumber.replaceAll("/", "-");
  const cleanToken = attemptToken.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12);
  if (!cleanToken) {
    throw new Error("Token percobaan transaksi Midtrans tidak valid.");
  }
  return `${slug}-${cleanToken}`;
}

/**
 * Mengambil nomor invoice kanonik `INV/RLI/YYYY/MM/NNNN` dari `order_id` Midtrans.
 * Juga mendukung kecocokan langsung bila `order_id` memakai format `INV/RLI/...`.
 */
export function parseInvoiceNumberFromMidtransOrderId(orderId: string): string | null {
  const trimmed = orderId.trim();
  const dashMatch = /^INV-RLI-(\d{4})-(\d{2})-(\d{4,})(?:-[a-zA-Z0-9]+)?$/.exec(trimmed);
  if (dashMatch) {
    return `INV/RLI/${dashMatch[1]}/${dashMatch[2]}/${dashMatch[3]}`;
  }
  const slashMatch = /^INV\/RLI\/(\d{4})\/(\d{2})\/(\d{4,})$/.exec(trimmed);
  if (slashMatch) {
    return trimmed;
  }
  return null;
}

/**
 * Mengurai `gross_amount` Midtrans ("4250000.00" atau "4250000") menjadi integer Rupiah.
 * Menolak angka desimal tak bulat (selain `.00`), negatif, atau di luar rentang aman.
 */
export function parseMidtransGrossAmount(raw: string | number): number | null {
  const str = typeof raw === "number" ? String(raw) : raw.trim();
  if (!/^\d+(?:\.0{1,2})?$/.test(str)) return null;
  const intPart = str.split(".")[0];
  const parsed = Number.parseInt(intPart, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0 || parsed > 1_000_000_000_000) {
    return null;
  }
  return parsed;
}

export function computeMidtransSignature({
  orderId,
  statusCode,
  grossAmount,
  serverKey,
}: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  serverKey: string;
}): string {
  return createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");
}

/**
 * Memeriksa signature SHA-512 webhook Midtrans dengan `timingSafeEqual`.
 * Selalu menolak bila `serverKey` kosong atau panjang hex tidak 128 karakter.
 */
export function verifyMidtransSignature({
  orderId,
  statusCode,
  grossAmount,
  serverKey,
  signatureKey,
}: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  serverKey: string;
  signatureKey: string;
}): boolean {
  if (!serverKey.trim()) return false;
  const provided = signatureKey.trim().toLowerCase();
  if (!/^[a-f0-9]{128}$/.test(provided)) return false;

  const expected = computeMidtransSignature({
    orderId,
    statusCode,
    grossAmount,
    serverKey,
  }).toLowerCase();

  return timingSafeEqual(Buffer.from(expected, "ascii"), Buffer.from(provided, "ascii"));
}

export const midtransWebhookSchema = z.object({
  order_id: z.string().trim().min(1).max(100),
  status_code: z.string().trim().min(1).max(16),
  gross_amount: z.union([z.string().trim().min(1).max(32), z.number().finite().positive()]),
  signature_key: z.string().trim().min(128).max(128),
  transaction_status: z.string().trim().min(1).max(40),
  fraud_status: z.string().trim().max(40).optional(),
  transaction_id: z.string().trim().max(120).optional(),
  payment_type: z.string().trim().max(60).optional(),
  custom_field1: z.string().trim().max(60).optional(),
});

export type MidtransWebhookPayload = z.output<typeof midtransWebhookSchema>;

export type MidtransNotificationOutcome = "PAID" | "PENDING" | "FAILED" | "IGNORED";

export function classifyMidtransNotification(
  transactionStatus: string,
  fraudStatus?: string,
): MidtransNotificationOutcome {
  const tx = transactionStatus.toLowerCase();
  const fraud = fraudStatus?.toLowerCase();

  if (tx === "settlement") return "PAID";
  if (tx === "capture") {
    if (!fraud || fraud === "accept") return "PAID";
    if (fraud === "challenge") return "PENDING";
    return "FAILED";
  }
  if (tx === "pending" || tx === "authorize") return "PENDING";
  if (tx === "deny" || tx === "cancel" || tx === "expire" || tx === "failure") return "FAILED";
  return "IGNORED";
}
