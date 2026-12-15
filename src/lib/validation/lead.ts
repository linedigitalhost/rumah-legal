import { z } from "@/lib/zod";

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

export const LEAD_STATUS_VALUES = ["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "LOST"] as const;

export const MANUAL_LEAD_SOURCES = ["whatsapp", "phone", "walk_in", "referral", "other"] as const;

const optionalAssignee = z
  .string()
  .trim()
  .max(64)
  .transform((v) => (v === "" ? null : v));

export const leadUpdateSchema = z.object({
  status: z.enum(LEAD_STATUS_VALUES, { error: "Pilih status lead yang valid." }),
  assigneeId: optionalAssignee,
});

export const manualLeadSchema = z.object({
  name: leadSchema.shape.name,
  phone: leadSchema.shape.phone,
  email: leadSchema.shape.email,
  serviceInterest: leadSchema.shape.serviceInterest,
  source: z.enum(MANUAL_LEAD_SOURCES, { error: "Pilih sumber lead yang valid." }),
  status: z.enum(LEAD_STATUS_VALUES, { error: "Pilih status lead yang valid." }),
  assigneeId: optionalAssignee,
  message: leadSchema.shape.message,
  consent: z.literal("on", {
    error: "Konfirmasi persetujuan pemrosesan data diperlukan sesuai UU PDP.",
  }),
});

export type LeadUpdateInput = z.output<typeof leadUpdateSchema>;
export type ManualLeadInput = z.output<typeof manualLeadSchema>;

export type LeadAdminFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

export const idleLeadAdminForm: LeadAdminFormState = { status: "idle" };

export function leadFieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key) errors[key] ??= issue.message;
  }
  return errors;
}
