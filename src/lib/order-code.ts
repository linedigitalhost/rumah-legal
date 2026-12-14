// Kode order RLI-YYMM-NNNN (ADR 0005). Bulan mengikuti WITA, nomor urut reset tiap bulan.

export function orderPeriod(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Makassar",
    year: "2-digit",
    month: "2-digit",
  }).formatToParts(date);
  const get = (type: "year" | "month") => parts.find((part) => part.type === type)!.value;
  return `${get("year")}${get("month")}`;
}

export function formatOrderCode(period: string, sequence: number): string {
  return `RLI-${period}-${String(sequence).padStart(4, "0")}`;
}
