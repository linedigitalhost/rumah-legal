import { z } from "@/lib/zod";

export const BANK_ACCOUNT_LIMITS = {
  bankNameMax: 60,
  accountNumberMin: 6,
  accountNumberMax: 34,
  accountHolderMax: 100,
  branchMax: 80,
  rejectionReasonMin: 5,
  rejectionReasonMax: 240,
} as const;

export type BankAccountItem = {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  branch: string | null;
  isActive: boolean;
};

export const bankAccountItemSchema = z.object({
  id: z.string().min(1).max(60),
  bankName: z.string().min(2).max(BANK_ACCOUNT_LIMITS.bankNameMax),
  accountNumber: z
    .string()
    .min(BANK_ACCOUNT_LIMITS.accountNumberMin)
    .max(BANK_ACCOUNT_LIMITS.accountNumberMax),
  accountHolder: z.string().min(2).max(BANK_ACCOUNT_LIMITS.accountHolderMax),
  branch: z.string().max(BANK_ACCOUNT_LIMITS.branchMax).nullable(),
  isActive: z.boolean(),
});

export const bankAccountFormSchema = z.object({
  bankName: z
    .string()
    .trim()
    .min(2, "Nama bank minimal 2 karakter.")
    .max(
      BANK_ACCOUNT_LIMITS.bankNameMax,
      `Nama bank maksimal ${BANK_ACCOUNT_LIMITS.bankNameMax} karakter.`,
    ),
  accountNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, " "))
    .refine(
      (v) => /^[0-9][0-9 -]{4,32}[0-9]$/.test(v),
      "Nomor rekening hanya boleh berisi angka, spasi, atau tanda hubung (6–34 karakter).",
    ),
  accountHolder: z
    .string()
    .trim()
    .min(2, "Nama pemilik rekening minimal 2 karakter.")
    .max(
      BANK_ACCOUNT_LIMITS.accountHolderMax,
      `Nama pemilik rekening maksimal ${BANK_ACCOUNT_LIMITS.accountHolderMax} karakter.`,
    ),
  branch: z
    .string()
    .trim()
    .max(
      BANK_ACCOUNT_LIMITS.branchMax,
      `Cabang maksimal ${BANK_ACCOUNT_LIMITS.branchMax} karakter.`,
    )
    .transform((v) => (v === "" ? null : v)),
  isActive: z.string().transform((v) => v === "on"),
});

export const paymentRejectionSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(
      BANK_ACCOUNT_LIMITS.rejectionReasonMin,
      `Alasan penolakan minimal ${BANK_ACCOUNT_LIMITS.rejectionReasonMin} karakter.`,
    )
    .max(
      BANK_ACCOUNT_LIMITS.rejectionReasonMax,
      `Alasan penolakan maksimal ${BANK_ACCOUNT_LIMITS.rejectionReasonMax} karakter.`,
    ),
});

export type BankAccountFormInput = z.output<typeof bankAccountFormSchema>;
export type PaymentRejectionInput = z.output<typeof paymentRejectionSchema>;

/** Mengaburkan sebagian nomor rekening untuk log audit tanpa menyimpan nomor utuh. */
export function maskAccountNumber(accountNumber: string): string {
  const clean = accountNumber.replace(/\D/g, "");
  if (clean.length <= 4) return "****";
  return `****${clean.slice(-4)}`;
}
