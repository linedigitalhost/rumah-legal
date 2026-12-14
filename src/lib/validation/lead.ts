import { z } from "zod";

// Form kontak (lead). Dipakai di server action; batas yang sama dipasang di atribut input.

export const LEAD_LIMITS = { name: 100, email: 150, phone: 20, message: 2000 } as const;

/** "0812-3456 789" / "+62 812..." → "081234567890" / "6281234..." */
export function normalizePhone(raw: string) {
  return raw.replace(/[^\d]/g, "");
}

export const leadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter.")
    .max(LEAD_LIMITS.name, `Nama maksimal ${LEAD_LIMITS.name} karakter.`),
  phone: z
    .string()
    .trim()
    .max(LEAD_LIMITS.phone, "Nomor telepon terlalu panjang.")
    .transform(normalizePhone)
    .pipe(
      z.string().regex(/^(0|62)\d{8,13}$/, "Masukkan nomor telepon/WhatsApp Indonesia yang valid."),
    ),
  email: z
    .string()
    .trim()
    .max(LEAD_LIMITS.email)
    .pipe(z.union([z.literal(""), z.email("Format email tidak valid.")]))
    .transform((v) => (v === "" ? null : v.toLowerCase())),
  serviceInterest: z
    .string()
    .trim()
    .max(100)
    .transform((v) => (v === "" ? null : v)),
  message: z
    .string()
    .trim()
    .min(10, "Ceritakan kebutuhan Anda minimal 10 karakter.")
    .max(LEAD_LIMITS.message, `Pesan maksimal ${LEAD_LIMITS.message} karakter.`),
  consent: z.literal("on", { error: "Persetujuan diperlukan agar kami dapat menghubungi Anda." }),
});

export type LeadInput = z.output<typeof leadSchema>;
export type LeadField = keyof z.input<typeof leadSchema>;
