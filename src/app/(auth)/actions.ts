"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { isStaffRole, safeNextPath } from "@/lib/roles";
import {
  backupCodeSchema,
  fieldErrors,
  type FormState,
  forgotSchema,
  resetSchema,
  signInSchema,
  signUpSchema,
  totpSchema,
} from "@/lib/validation/auth";
import { getAuth } from "@/server/auth";
import { allowAttempt, authErrorCode, GENERIC_ERROR, TOO_MANY } from "@/server/auth/action-utils";
import { db } from "@/server/db";

function str(formData: FormData, key: string) {
  return String(formData.get(key) ?? "");
}

const invalid = (errors: Record<string, string>, values: Record<string, string>): FormState => ({
  status: "error",
  message: "Periksa kembali isian yang ditandai.",
  errors,
  values,
});

async function homeFor(userId: string, next: string): Promise<string> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  return safeNextPath(next, user && isStaffRole(user.role) ? "/admin" : "/akun");
}

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: str(formData, "email") };
  const parsed = signInSchema.safeParse({ ...values, password: str(formData, "password") });
  if (!parsed.success) return invalid(fieldErrors(parsed.error), values);
  const { email, password } = parsed.data;

  const allowed = await allowAttempt("signin", {
    perIp: 20,
    perSubject: 8,
    subject: email,
    minutes: 15,
  });
  if (!allowed) return { status: "error", message: TOO_MANY, values };

  const next = str(formData, "next");
  let target: string;
  try {
    const result = await getAuth().api.signInEmail({
      // callbackURL dipakai tautan verifikasi yang dikirim ulang.
      body: { email, password, callbackURL: "/masuk?terverifikasi=1" },
      headers: await headers(),
    });
    target =
      "twoFactorRedirect" in result
        ? `/masuk/dua-langkah?next=${encodeURIComponent(safeNextPath(next, ""))}`
        : await homeFor(result.user.id, next);
  } catch (error) {
    const code = authErrorCode(error);
    if (code === "EMAIL_NOT_VERIFIED") {
      return {
        status: "error",
        message: "Email belum diverifikasi. Kami mengirim ulang tautan verifikasi ke email Anda.",
        values,
      };
    }
    if (code === "ACCOUNT_DISABLED") {
      return { status: "error", message: "Akun ini dinonaktifkan. Hubungi kami.", values };
    }
    if (code) return { status: "error", message: "Email atau kata sandi salah.", values };
    console.error("[auth] masuk gagal:", error);
    return { status: "error", message: GENERIC_ERROR, values };
  }
  redirect(target);
}

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = {
    name: str(formData, "name"),
    email: str(formData, "email"),
    consent: str(formData, "consent"),
  };
  const parsed = signUpSchema.safeParse({ ...values, password: str(formData, "password") });
  if (!parsed.success) return invalid(fieldErrors(parsed.error), values);
  const { name, email, password } = parsed.data;

  if (!(await allowAttempt("signup", { perIp: 5, minutes: 60 }))) {
    return { status: "error", message: TOO_MANY, values };
  }
  try {
    await getAuth().api.signUpEmail({
      body: { name, email, password, callbackURL: "/masuk?terverifikasi=1" },
      headers: await headers(),
    });
  } catch (error) {
    console.error("[auth] daftar gagal:", error);
    return { status: "error", message: GENERIC_ERROR, values };
  }
  // Jawaban sama baik email baru maupun sudah terdaftar (tidak membocorkan akun).
  return {
    status: "success",
    message: `Bila ${email} belum terdaftar, kami telah mengirim tautan verifikasi. Periksa kotak masuk dan folder spam.`,
  };
}

export async function forgotPasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { email: str(formData, "email") };
  const parsed = forgotSchema.safeParse(values);
  if (!parsed.success) return invalid(fieldErrors(parsed.error), values);
  const { email } = parsed.data;

  const allowed = await allowAttempt("forgot", {
    perIp: 10,
    perSubject: 3,
    subject: email,
    minutes: 15,
  });
  if (!allowed) return { status: "error", message: TOO_MANY, values };
  try {
    await getAuth().api.requestPasswordReset({
      body: { email, redirectTo: "/setel-sandi" },
      headers: await headers(),
    });
  } catch (error) {
    console.error("[auth] permintaan reset gagal:", error);
    return { status: "error", message: GENERIC_ERROR, values };
  }
  return {
    status: "success",
    message: "Bila email tersebut terdaftar, kami telah mengirim tautan untuk menyetel kata sandi.",
  };
}

export async function resetPasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = resetSchema.safeParse({
    token: str(formData, "token"),
    password: str(formData, "password"),
    confirm: str(formData, "confirm"),
  });
  if (!parsed.success) return invalid(fieldErrors(parsed.error), {});
  if (!(await allowAttempt("reset", { perIp: 10, minutes: 15 }))) {
    return { status: "error", message: TOO_MANY };
  }
  try {
    await getAuth().api.resetPassword({
      body: { token: parsed.data.token, newPassword: parsed.data.password },
    });
  } catch (error) {
    if (authErrorCode(error)) {
      return {
        status: "error",
        message: "Tautan tidak berlaku atau sudah kedaluwarsa. Minta tautan baru.",
      };
    }
    console.error("[auth] reset gagal:", error);
    return { status: "error", message: GENERIC_ERROR };
  }
  redirect("/masuk?sandi=diubah");
}

async function verifySecondFactor(
  formData: FormData,
  method: "totp" | "backup",
): Promise<FormState> {
  const schema = method === "totp" ? totpSchema : backupCodeSchema;
  const parsed = schema.safeParse({ code: str(formData, "code") });
  if (!parsed.success) return invalid(fieldErrors(parsed.error), {});
  if (!(await allowAttempt("2fa", { perIp: 10, minutes: 15 }))) {
    return { status: "error", message: TOO_MANY };
  }
  let target: string;
  try {
    const request = { body: { code: parsed.data.code }, headers: await headers() };
    const result =
      method === "totp"
        ? await getAuth().api.verifyTOTP(request)
        : await getAuth().api.verifyBackupCode(request);
    target = await homeFor(result.user.id, str(formData, "next"));
  } catch (error) {
    if (authErrorCode(error)) {
      return {
        status: "error",
        message: "Kode tidak valid atau sesi verifikasi habis. Coba lagi, atau masuk ulang.",
      };
    }
    console.error("[auth] 2FA gagal:", error);
    return { status: "error", message: GENERIC_ERROR };
  }
  redirect(target);
}

export async function verifyTotpAction(_prev: FormState, formData: FormData) {
  return verifySecondFactor(formData, "totp");
}

export async function verifyBackupCodeAction(_prev: FormState, formData: FormData) {
  return verifySecondFactor(formData, "backup");
}
