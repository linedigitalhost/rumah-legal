import { z } from "@/lib/zod";

import { normalizePhone } from "@/lib/validation/lead";

// Validasi pengelolaan pengguna dan peran staf (/admin/pengguna).

export const USER_LIMITS = {
  nameMax: 100,
  emailMax: 150,
  phoneMax: 20,
} as const;

export const ALL_ROLES = ["CLIENT", "STAFF", "ADMIN", "DIRECTOR", "SUPER_ADMIN"] as const;
export const STAFF_ASSIGNABLE_ROLES = ["STAFF", "ADMIN", "DIRECTOR", "SUPER_ADMIN"] as const;

const nameField = z
  .string()
  .trim()
  .min(2, "Nama minimal 2 karakter.")
  .max(USER_LIMITS.nameMax, `Nama maksimal ${USER_LIMITS.nameMax} karakter.`);

const emailField = z
  .string()
  .trim()
  .max(USER_LIMITS.emailMax, `Email maksimal ${USER_LIMITS.emailMax} karakter.`)
  .pipe(z.email("Masukkan alamat email yang valid."))
  .transform((v) => v.toLowerCase());

const optionalPhoneField = z
  .string()
  .trim()
  .max(USER_LIMITS.phoneMax, "Nomor telepon terlalu panjang.")
  .transform((raw) => (raw === "" ? "" : normalizePhone(raw)))
  .pipe(
    z.union([
      z.literal(""),
      z.string().regex(/^(0|62)\d{8,13}$/, "Masukkan nomor telepon/WhatsApp Indonesia yang valid."),
    ]),
  )
  .transform((v) => (v === "" ? null : v));

const checkboxField = z
  .union([z.literal("on"), z.literal("true"), z.literal(""), z.boolean()])
  .transform((v) => v === "on" || v === "true" || v === true);

export const createStaffUserSchema = z.object({
  name: nameField,
  email: emailField,
  phone: optionalPhoneField,
  role: z.enum(STAFF_ASSIGNABLE_ROLES, { error: "Pilih peran staf yang valid." }),
});

export const updateUserSchema = z.object({
  name: nameField,
  phone: optionalPhoneField,
  role: z.enum(ALL_ROLES, { error: "Pilih peran pengguna yang valid." }),
  isActive: checkboxField,
});

export type CreateStaffUserInput = z.output<typeof createStaffUserSchema>;
export type UpdateUserInput = z.output<typeof updateUserSchema>;

export type UserAdminFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

export const idleUserAdminForm: UserAdminFormState = { status: "idle" };

export function userFieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key) errors[key] ??= issue.message;
  }
  return errors;
}
