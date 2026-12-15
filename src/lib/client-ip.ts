/**
 * IP klien untuk pembatasan percobaan (rate limit) dan pencatatan.
 *
 * Hanya `cf-connecting-ip` yang dipercaya. Header itu selalu diatur oleh Cloudflare
 * Tunnel, dan aplikasi tidak boleh dicapai langsung dari internet (lihat docs/DEPLOY.md),
 * sehingga klien tidak bisa menyuntiknya. `x-forwarded-for` dan `x-real-ip` sengaja
 * diabaikan: keduanya bisa dipalsukan bila aplikasi suatu hari dapat dijangkau langsung.
 * Tanpa header itu hasilnya "unknown", dan semua permintaan tanpa IP berbagi satu bucket.
 */
export function clientIp(headers: Headers): string {
  return headers.get("cf-connecting-ip")?.trim() || "unknown";
}
