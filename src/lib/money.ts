// Format uang Rupiah (ADR 0005: rupiah bulat, tanpa desimal).

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** 1250000 → "Rp 1.250.000" (spasi tak terputus mengikuti locale id-ID). */
export function formatRupiah(amount: number | bigint | string): string {
  const value = typeof amount === "string" ? BigInt(amount) : amount;
  return rupiahFormatter.format(value);
}

/**
 * Label harga paket layanan. Harga 0 berarti belum ditetapkan → "Hubungi kami".
 * Dipakai di kartu layanan & halaman detail paket.
 */
export function packagePriceLabel(priceFrom: number): { prefix: string | null; value: string } {
  if (priceFrom <= 0) return { prefix: null, value: "Hubungi kami" };
  return { prefix: "Mulai dari", value: formatRupiah(priceFrom) };
}

/** BigInt (harga properti) tidak bisa dikirim ke client sebagai JSON → ubah ke string. */
export function bigintToString(value: bigint): string {
  return value.toString();
}

/**
 * Isian Rupiah dari formulir/URL → BigInt. Menerima "1500000", "1.500.000", "Rp 1.500.000,00".
 * Pecahan selain ",00" atau ",-" ditolak agar "1.500.000,50" tidak terbaca 100 kali lipat.
 */
export function parseRupiahInput(raw: string): bigint | null {
  const text = raw
    .replace(/\s/g, "")
    .replace(/^rp\.?/i, "")
    .replace(/,(00|-)$/, "");
  if (!/^(\d+|\d{1,3}(\.\d{3})+|\d{1,3}(,\d{3})+)$/.test(text)) return null;
  return BigInt(text.replace(/[.,]/g, ""));
}
