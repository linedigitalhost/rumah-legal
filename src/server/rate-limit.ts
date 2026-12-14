import "server-only";

// Rate limit sederhana di memori (cukup untuk satu instance di CasaOS, ADR 0002).
// Bila kelak memakai beberapa instance, pindahkan ke Postgres/Redis.

type Bucket = { hits: number[] };
const buckets = new Map<string, Bucket>();
let lastSweep = 0;

/**
 * Mencatat satu percobaan untuk `key`. true = diizinkan, false = melewati batas.
 * @param limit jumlah maksimum dalam jendela waktu
 * @param windowMs panjang jendela (ms)
 */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  sweep(now, windowMs);
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  if (bucket.hits.length >= limit) {
    buckets.set(key, bucket);
    return false;
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  return true;
}

function sweep(now: number, windowMs: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    if (bucket.hits.every((t) => now - t >= windowMs)) buckets.delete(key);
  }
}

/** IP klien di belakang Cloudflare Tunnel. */
export function clientIp(headers: Headers): string {
  return (
    headers.get("cf-connecting-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("x-real-ip") ??
    "unknown"
  );
}
