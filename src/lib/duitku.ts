import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "@/lib/zod";

// Duitku POP (https://docs.duitku.com/pop/id/): buat transaksi, lalu klien diarahkan ke paymentUrl.
export function getDuitkuEndpoints(isProduction: boolean) {
  return {
    transactionStatusUrl: isProduction
      ? "https://passport.duitku.com/webapi/api/merchant/transactionStatus"
      : "https://sandbox.duitku.com/webapi/api/merchant/transactionStatus",
    createInvoiceUrl: isProduction
      ? "https://api-prod.duitku.com/api/merchant/createInvoice"
      : "https://api-sandbox.duitku.com/api/merchant/createInvoice",
  };
}

/** Alamat pembayaran tujuan browser: hanya HTTPS milik Duitku. */
export function isDuitkuPaymentUrl(value: unknown): value is string {
  if (typeof value !== "string" || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && url.hostname.endsWith(".duitku.com");
}

const hmac = (value: string, apiKey: string) =>
  createHmac("sha256", apiKey).update(value).digest("hex");

/** Header `x-duitku-signature` versi 2: merchantCode + timestamp + sha256(badan JSON). */
export function createDuitkuRequestSignature({
  merchantCode,
  timestamp,
  body,
  apiKey,
}: {
  merchantCode: string;
  timestamp: string;
  body: string;
  apiKey: string;
}): string {
  const bodyHash = createHash("sha256").update(body).digest("hex");
  return hmac(`${merchantCode}${timestamp}${bodyHash}`, apiKey);
}

export function createDuitkuStatusSignature(
  merchantCode: string,
  merchantOrderId: string,
  apiKey: string,
): string {
  return hmac(merchantCode + merchantOrderId, apiKey);
}

const duitkuStatusBase = z.object({ merchantOrderId: z.string().min(1).max(50) });

export const duitkuStatusSchema = z.discriminatedUnion("statusCode", [
  duitkuStatusBase.extend({
    statusCode: z.literal("00"),
    amount: z
      .union([z.string(), z.number()])
      .transform(String)
      .refine((value) => parseGatewayAmount(value) !== null),
    reference: z.string().trim().min(1).max(100),
  }),
  duitkuStatusBase.extend({ statusCode: z.literal("01") }),
  duitkuStatusBase.extend({ statusCode: z.literal("02") }),
]);

export const duitkuCallbackSchema = z.object({
  merchantCode: z.string().min(1).max(40),
  // Dipakai apa adanya untuk tanda tangan: jangan diformat ulang.
  amount: z.string().min(1).max(32),
  merchantOrderId: z.string().min(1).max(50),
  reference: z.string().max(100).default(""),
  paymentCode: z.string().max(10).default(""),
  resultCode: z.string().min(1).max(4),
  publisherOrderId: z.string().max(100).default(""),
  signature: z.string().length(64),
});

export type DuitkuCallback = z.output<typeof duitkuCallbackSchema>;

/**
 * Tanda tangan callback versi 2. Versi ini mencakup `resultCode`, sehingga hasil transaksi
 * tidak dapat diubah tanpa API key.
 */
export function computeDuitkuCallbackSignature(
  data: Omit<DuitkuCallback, "signature">,
  apiKey: string,
): string {
  const { merchantCode, amount, merchantOrderId, reference, paymentCode } = data;
  return hmac(
    `${merchantCode}${amount}${merchantOrderId}${reference}${paymentCode}${data.resultCode}${data.publisherOrderId}`,
    apiKey,
  );
}

export function verifyDuitkuCallbackSignature(data: DuitkuCallback, apiKey: string): boolean {
  if (!apiKey.trim()) return false;
  const provided = data.signature.toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(provided)) return false;
  const expected = computeDuitkuCallbackSignature(data, apiKey);
  return timingSafeEqual(Buffer.from(expected, "ascii"), Buffer.from(provided, "ascii"));
}

export type DuitkuOutcome = "PAID" | "FAILED" | "IGNORED";

export function classifyDuitkuResult(resultCode: string): DuitkuOutcome {
  if (resultCode === "00") return "PAID";
  if (resultCode === "01") return "FAILED";
  return "IGNORED";
}

/**
 * Mengubah nomor invoice `INV/RLI/YYYY/MM/NNNN` menjadi `merchantOrderId` unik per percobaan
 * (`INV-RLI-YYYY-MM-NNNN-<token>`, di bawah batas 50 karakter).
 */
export function buildGatewayOrderId(invoiceNumber: string, attemptToken: string): string {
  const slug = invoiceNumber.replaceAll("/", "-");
  const cleanToken = attemptToken.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12);
  if (!cleanToken) {
    throw new Error("Token percobaan transaksi tidak valid.");
  }
  return `${slug}-${cleanToken}`;
}

export function parseInvoiceNumberFromGatewayOrderId(orderId: string): string | null {
  const match = /^INV-RLI-(\d{4})-(\d{2})-(\d{4,})-[a-zA-Z0-9]+$/.exec(orderId);
  return match ? `INV/RLI/${match[1]}/${match[2]}/${match[3]}` : null;
}

/** Nominal Rupiah bulat ("4250000" atau "4250000.00"); selain itu ditolak. */
export function parseGatewayAmount(raw: string): number | null {
  if (!/^\d+(?:\.0{1,2})?$/.test(raw)) return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0 || parsed > 1_000_000_000_000) return null;
  return parsed;
}
