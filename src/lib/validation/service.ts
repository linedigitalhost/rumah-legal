import { z } from "@/lib/zod";

// Validasi pengelolaan kategori, paket layanan, dan syarat dokumen (/admin/layanan).
// Dipakai di server action; batas yang sama dapat dipasang di atribut input UI.

export const SERVICE_LIMITS = {
  nameMax: 120,
  slugMax: 100,
  kbliMax: 20,
  summaryMax: 300,
  descriptionMax: 5000,
  priceMax: 2_000_000_000, // batas aman INT4 PostgreSQL (maks ~2,14 miliar)
  priceNoteMax: 200,
  estimatedDaysMax: 120,
  sortOrderMax: 9999,
  requirementLabelMax: 160,
  requirementDescriptionMax: 500,
  maxFilesMax: 20,
} as const;

export const CATEGORY_ICONS = ["scale", "receipt", "briefcase", "building"] as const;
export type CategoryIconName = (typeof CATEGORY_ICONS)[number];

export const categoryIconLabels: Record<CategoryIconName, string> = {
  scale: "Timbangan (Hukum & Perizinan)",
  receipt: "Kwitansi (Pajak)",
  briefcase: "Tas Kerja (Bisnis)",
  building: "Gedung (Properti)",
};

export const DOCUMENT_MIME_OPTIONS = [
  { value: "application/pdf", label: "PDF (.pdf)" },
  { value: "image/jpeg", label: "JPG / JPEG (.jpg, .jpeg)" },
  { value: "image/png", label: "PNG (.png)" },
  {
    value: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    label: "DOCX (.docx)",
  },
] as const;

export const ALLOWED_DOCUMENT_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const documentMimeShortLabels: Record<string, string> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
};

/** Mengubah nama layanan menjadi saran slug huruf kecil bertanda hubung. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const slugField = z
  .string()
  .trim()
  .min(2, "Slug minimal 2 karakter.")
  .max(SERVICE_LIMITS.slugMax, `Slug maksimal ${SERVICE_LIMITS.slugMax} karakter.`)
  .transform((v) => v.toLowerCase())
  .pipe(
    z
      .string()
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).",
      ),
  );

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter.`)
    .transform((v) => (v === "" ? null : v));

const checkboxField = z
  .union([z.literal("on"), z.literal("true"), z.literal(""), z.boolean()])
  .transform((v) => v === "on" || v === "true" || v === true);

function integerField({
  min,
  max,
  message,
  maxMessage,
}: {
  min: number;
  max: number;
  message: string;
  maxMessage: string;
}) {
  return z
    .string()
    .trim()
    .regex(/^\d+$/, message)
    .transform((v) => Number.parseInt(v, 10))
    .refine((v) => Number.isSafeInteger(v) && v >= min, message)
    .refine((v) => v <= max, maxMessage);
}

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama kategori minimal 2 karakter.")
    .max(SERVICE_LIMITS.nameMax, `Nama kategori maksimal ${SERVICE_LIMITS.nameMax} karakter.`),
  slug: slugField,
  kbli: optionalText(SERVICE_LIMITS.kbliMax, "Kode KBLI"),
  summary: z
    .string()
    .trim()
    .min(10, "Ringkasan minimal 10 karakter.")
    .max(SERVICE_LIMITS.summaryMax, `Ringkasan maksimal ${SERVICE_LIMITS.summaryMax} karakter.`),
  description: optionalText(SERVICE_LIMITS.descriptionMax, "Deskripsi"),
  icon: z.enum(CATEGORY_ICONS, { error: "Pilih ikon kategori yang tersedia." }),
  sortOrder: integerField({
    min: 0,
    max: SERVICE_LIMITS.sortOrderMax,
    message: "Urutan harus berupa angka bulat 0 atau lebih.",
    maxMessage: `Urutan maksimal ${SERVICE_LIMITS.sortOrderMax}.`,
  }),
  isActive: checkboxField,
});

export const packageSchema = z.object({
  categoryId: z.string().trim().min(1, "Pilih kategori layanan."),
  name: z
    .string()
    .trim()
    .min(2, "Nama paket minimal 2 karakter.")
    .max(SERVICE_LIMITS.nameMax, `Nama paket maksimal ${SERVICE_LIMITS.nameMax} karakter.`),
  slug: slugField,
  summary: z
    .string()
    .trim()
    .min(10, "Ringkasan minimal 10 karakter.")
    .max(SERVICE_LIMITS.summaryMax, `Ringkasan maksimal ${SERVICE_LIMITS.summaryMax} karakter.`),
  description: optionalText(SERVICE_LIMITS.descriptionMax, "Deskripsi"),
  priceFrom: integerField({
    min: 0,
    max: SERVICE_LIMITS.priceMax,
    message: "Masukkan harga dalam rupiah bulat (angka 0 atau lebih).",
    maxMessage: "Harga maksimal Rp 2.000.000.000.",
  }),
  priceNote: optionalText(SERVICE_LIMITS.priceNoteMax, "Catatan harga"),
  estimatedDays: optionalText(SERVICE_LIMITS.estimatedDaysMax, "Perkiraan waktu"),
  sortOrder: integerField({
    min: 0,
    max: SERVICE_LIMITS.sortOrderMax,
    message: "Urutan harus berupa angka bulat 0 atau lebih.",
    maxMessage: `Urutan maksimal ${SERVICE_LIMITS.sortOrderMax}.`,
  }),
  isFeatured: checkboxField,
  isActive: checkboxField,
});

export const requirementSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, "Nama syarat dokumen minimal 2 karakter.")
    .max(
      SERVICE_LIMITS.requirementLabelMax,
      `Nama syarat dokumen maksimal ${SERVICE_LIMITS.requirementLabelMax} karakter.`,
    ),
  description: optionalText(SERVICE_LIMITS.requirementDescriptionMax, "Keterangan"),
  isRequired: checkboxField,
  acceptedMime: z
    .array(z.enum(ALLOWED_DOCUMENT_MIMES, { error: "Format dokumen tidak didukung." }))
    .min(1, "Pilih minimal satu format dokumen yang diterima."),
  maxFiles: integerField({
    min: 1,
    max: SERVICE_LIMITS.maxFilesMax,
    message: "Jumlah maksimal berkas harus berupa angka bulat minimal 1.",
    maxMessage: `Jumlah maksimal berkas adalah ${SERVICE_LIMITS.maxFilesMax}.`,
  }),
  sortOrder: integerField({
    min: 0,
    max: SERVICE_LIMITS.sortOrderMax,
    message: "Urutan harus berupa angka bulat 0 atau lebih.",
    maxMessage: `Urutan maksimal ${SERVICE_LIMITS.sortOrderMax}.`,
  }),
});

export type CategoryInput = z.output<typeof categorySchema>;
export type PackageInput = z.output<typeof packageSchema>;
export type RequirementInput = z.output<typeof requirementSchema>;

export type ServiceFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
  /** Penanda waktu respons sukses untuk mereset form tambah. */
  savedAt?: number;
};

export const idleServiceForm: ServiceFormState = { status: "idle" };

export function serviceFieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key) errors[key] ??= issue.message;
  }
  return errors;
}
