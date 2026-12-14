import { z } from "zod";

export const PASSWORD_MIN = 10;

const email = z
  .string()
  .trim()
  .max(150)
  .pipe(z.email("Masukkan alamat email yang valid."))
  .transform((v) => v.toLowerCase());

const newPassword = z
  .string()
  .min(PASSWORD_MIN, `Kata sandi minimal ${PASSWORD_MIN} karakter.`)
  .max(128, "Kata sandi maksimal 128 karakter.");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Masukkan kata sandi.").max(128),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(100),
  email,
  password: newPassword,
  consent: z.literal("on", { error: "Persetujuan diperlukan untuk membuat akun." }),
});

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({
    token: z.string().min(1).max(200),
    password: newPassword,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "Konfirmasi kata sandi tidak sama.",
  });

export const totpSchema = z.object({
  code: z
    .string()
    .transform((v) => v.replace(/\s/g, ""))
    .pipe(z.string().regex(/^\d{6}$/, "Masukkan 6 digit kode dari aplikasi autentikator.")),
});

export const backupCodeSchema = z.object({
  code: z.string().trim().min(6, "Masukkan kode cadangan.").max(40),
});

export type FormState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

export const idle: FormState = { status: "idle" };

/** Ubah hasil zod menjadi pesan per kolom. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}
