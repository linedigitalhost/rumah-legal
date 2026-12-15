import { z } from "@/lib/zod";

import { defaultInvoiceDueDate, parseWitaDueDate } from "@/lib/invoice";
import { parseRupiahInput } from "@/lib/money";

export const INVOICE_LIMITS = {
  amountMax: 2_000_000_000, // batas aman INT4 PostgreSQL
  descriptionMax: 500,
  voidReasonMax: 240,
} as const;

export const invoiceFormSchema = z.object({
  amount: z
    .string()
    .trim()
    .transform((raw, ctx) => {
      const parsed = parseRupiahInput(raw);
      if (parsed === null) {
        ctx.addIssue({ code: "custom", message: "Masukkan nominal Rupiah bulat yang valid." });
        return z.NEVER;
      }
      if (parsed <= BigInt(0)) {
        ctx.addIssue({ code: "custom", message: "Nominal tagihan harus lebih dari Rp 0." });
        return z.NEVER;
      }
      if (parsed > BigInt(INVOICE_LIMITS.amountMax)) {
        ctx.addIssue({
          code: "custom",
          message: `Nominal maksimal Rp ${INVOICE_LIMITS.amountMax.toLocaleString("id-ID")} per invoice.`,
        });
        return z.NEVER;
      }
      return Number(parsed);
    }),
  description: z
    .string()
    .trim()
    .max(
      INVOICE_LIMITS.descriptionMax,
      `Keterangan maksimal ${INVOICE_LIMITS.descriptionMax} karakter.`,
    )
    .transform((v) => (v === "" ? null : v)),
  dueDate: z
    .string()
    .trim()
    .transform((raw, ctx) => {
      if (raw === "") return defaultInvoiceDueDate();
      const parsed = parseWitaDueDate(raw);
      if (!parsed) {
        ctx.addIssue({ code: "custom", message: "Format tanggal jatuh tempo tidak valid." });
        return z.NEVER;
      }
      return parsed;
    }),
});

export type InvoiceFormInput = z.output<typeof invoiceFormSchema>;
