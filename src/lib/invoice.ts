import type { InvoiceStatus, OrderStatus } from "@/generated/prisma/client";

// Aturan nomor & siklus hidup Invoice (C-06, ADR 0005).
// Nomor berformat INV/RLI/YYYY/MM/NNNN memakai kalender WITA (Asia/Makassar).

export const INVOICE_STATUS_FLOW: Record<InvoiceStatus, readonly InvoiceStatus[]> = {
  DRAFT: ["ISSUED", "VOID"],
  ISSUED: ["PAID", "VOID"],
  PAID: [],
  VOID: [],
};

export function canTransitionInvoice(from: InvoiceStatus, to: InvoiceStatus): boolean {
  return INVOICE_STATUS_FLOW[from].includes(to);
}

// Draf belum diajukan klien; ditolak/dibatalkan tidak boleh ditagih atau dibayar.
export function isOrderBillable(status: OrderStatus): boolean {
  return status !== "DRAFT" && status !== "REJECTED" && status !== "CANCELLED";
}

export const UNBILLABLE_ORDER_MESSAGE =
  "Order berstatus Draf, Ditolak, atau Dibatalkan tidak dapat ditagih atau dibayar.";

export function invoicePeriod(date = new Date()): { key: string; year: string; month: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")!.value;
  const month = parts.find((p) => p.type === "month")!.value;
  return { key: `invoice:${year}-${month}`, year, month };
}

export function formatInvoiceNumber(year: string, month: string, seq: number): string {
  return `INV/RLI/${year}/${month}/${String(seq).padStart(4, "0")}`;
}

export const DEFAULT_INVOICE_DUE_DAYS = 7;

/** Tanggal jatuh tempo bawaan: 7 hari dari tanggal terbit/buat. */
export function defaultInvoiceDueDate(from = new Date()): Date {
  return new Date(from.getTime() + DEFAULT_INVOICE_DUE_DAYS * 24 * 60 * 60 * 1000);
}

/** Mengubah Date menjadi string input HTML date (YYYY-MM-DD) dalam zona waktu WITA. */
export function toWitaDateInput(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value;
  const d = parts.find((p) => p.type === "day")!.value;
  return `${y}-${m}-${d}`;
}

/** Mengubah input YYYY-MM-DD (akhir hari WITA 23:59:59+08:00) menjadi Date UTC. */
export function parseWitaDueDate(ymd: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  // 23:59:59 WITA (+08:00)
  return new Date(`${match[1]}-${match[2]}-${match[3]}T23:59:59+08:00`);
}
