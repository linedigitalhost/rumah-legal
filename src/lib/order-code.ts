// Kode order RLI-YYMM-XXXXXXXX (ADR 0005). Bulan mengikuti WITA. Akhirannya acak, bukan nomor
// urut: kode ini cukup untuk melihat status di /cek-status, jadi tidak boleh bisa ditebak.

// 32 karakter tanpa I, O, 0, 1 agar tidak tertukar saat dibaca atau diketik ulang.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const SUFFIX_LENGTH = 8;

export const ORDER_CODE_PATTERN = new RegExp(`^RLI-\\d{4}-[${ALPHABET}]{${SUFFIX_LENGTH}}$`);
export const ORDER_CODE_EXAMPLE = "RLI-2612-7KQ3MX9P";

export function orderPeriod(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Makassar",
    year: "2-digit",
    month: "2-digit",
  }).formatToParts(date);
  const get = (type: "year" | "month") => parts.find((part) => part.type === type)!.value;
  return `${get("year")}${get("month")}`;
}

export function generateOrderCode(period: string): string {
  // 256 habis dibagi 32, jadi sisa bagi tidak membuat karakter tertentu lebih sering muncul.
  const bytes = crypto.getRandomValues(new Uint8Array(SUFFIX_LENGTH));
  const suffix = Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join("");
  return `RLI-${period}-${suffix}`;
}
