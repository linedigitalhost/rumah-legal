import { z } from "@/lib/zod";

import { isValidRecordId } from "@/lib/validation/id";

export const CONTENT_LIMITS = {
  clientNameMax: 100,
  clientRoleMax: 120,
  quoteMax: 600,
  teamNameMax: 100,
  positionMax: 120,
  bioMax: 800,
  faqQuestionMax: 240,
  faqAnswerMax: 4000,
  sortOrderMax: 999,
} as const;

const optionalTrimmed = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter.`)
    .transform((v) => (v === "" ? null : v));

const sortOrderField = z
  .string()
  .trim()
  .transform((raw, ctx) => {
    if (raw === "") return 0;
    if (!/^\d+$/.test(raw)) {
      ctx.addIssue({ code: "custom", message: "Urutan harus berupa angka bulat 0 atau lebih." });
      return z.NEVER;
    }
    const n = Number.parseInt(raw, 10);
    if (n < 0 || n > CONTENT_LIMITS.sortOrderMax) {
      ctx.addIssue({ code: "custom", message: `Urutan maksimal ${CONTENT_LIMITS.sortOrderMax}.` });
      return z.NEVER;
    }
    return n;
  });

const optionalPhotoField = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || isValidRecordId(v), "ID foto tidak valid.");

const activeField = z.string().transform((v) => v === "on");

export const testimonialSchema = z.object({
  clientName: z
    .string()
    .trim()
    .min(2, "Nama klien minimal 2 karakter.")
    .max(
      CONTENT_LIMITS.clientNameMax,
      `Nama klien maksimal ${CONTENT_LIMITS.clientNameMax} karakter.`,
    ),
  clientRole: optionalTrimmed(CONTENT_LIMITS.clientRoleMax, "Peran / perusahaan klien"),
  quote: z
    .string()
    .trim()
    .min(10, "Kutipan testimoni minimal 10 karakter.")
    .max(
      CONTENT_LIMITS.quoteMax,
      `Kutipan testimoni maksimal ${CONTENT_LIMITS.quoteMax} karakter.`,
    ),
  rating: z
    .string()
    .trim()
    .transform((raw, ctx) => {
      if (raw === "") return null;
      if (!/^[1-5]$/.test(raw)) {
        ctx.addIssue({ code: "custom", message: "Penilaian harus antara 1 sampai 5 bintang." });
        return z.NEVER;
      }
      return Number.parseInt(raw, 10);
    }),
  photoId: optionalPhotoField,
  sortOrder: sortOrderField,
  isActive: activeField,
});

export const teamMemberSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama anggota tim minimal 2 karakter.")
    .max(CONTENT_LIMITS.teamNameMax, `Nama maksimal ${CONTENT_LIMITS.teamNameMax} karakter.`),
  position: z
    .string()
    .trim()
    .min(2, "Jabatan minimal 2 karakter.")
    .max(CONTENT_LIMITS.positionMax, `Jabatan maksimal ${CONTENT_LIMITS.positionMax} karakter.`),
  bio: optionalTrimmed(CONTENT_LIMITS.bioMax, "Profil singkat"),
  photoId: optionalPhotoField,
  sortOrder: sortOrderField,
  isActive: activeField,
});

export const faqSchema = z.object({
  question: z
    .string()
    .trim()
    .min(5, "Pertanyaan minimal 5 karakter.")
    .max(
      CONTENT_LIMITS.faqQuestionMax,
      `Pertanyaan maksimal ${CONTENT_LIMITS.faqQuestionMax} karakter.`,
    ),
  answer: z
    .string()
    .trim()
    .min(10, "Jawaban minimal 10 karakter.")
    .max(CONTENT_LIMITS.faqAnswerMax, `Jawaban maksimal ${CONTENT_LIMITS.faqAnswerMax} karakter.`),
  categoryId: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .refine((v) => v === null || isValidRecordId(v), "Kategori layanan tidak valid."),
  sortOrder: sortOrderField,
  isActive: activeField,
});

export type TestimonialInput = z.output<typeof testimonialSchema>;
export type TeamMemberInput = z.output<typeof teamMemberSchema>;
export type FaqInput = z.output<typeof faqSchema>;
