"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { bankAccountFormSchema } from "@/lib/validation/payment";
import { serviceFieldErrors, type ServiceFormState } from "@/lib/validation/service";
import { requireRole } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import {
  BANK_MANAGERS,
  BankAccountError,
  createBankAccount,
  deleteBankAccount,
  updateBankAccount,
} from "@/server/services/bank-account.service";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "");
}

function checkboxStr(formData: FormData, key: string): string {
  return formData.get(key) ? "on" : "";
}

function invalid(
  errors: Record<string, string>,
  values?: Record<string, string>,
): ServiceFormState {
  return {
    status: "error",
    message: "Periksa kembali isian yang ditandai.",
    errors,
    values,
  };
}

function handleBankError(error: unknown, values?: Record<string, string>): ServiceFormState {
  if (error instanceof BankAccountError) {
    return { status: "error", message: error.message, values };
  }
  console.error("[admin/pembayaran] gagal mengelola rekening:", error);
  return {
    status: "error",
    message: "Terjadi gangguan di sisi kami. Perubahan belum disimpan.",
    values,
  };
}

export async function createBankAccountAction(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(BANK_MANAGERS, "/admin/pembayaran");

  const values = {
    bankName: str(formData, "bankName"),
    accountNumber: str(formData, "accountNumber"),
    accountHolder: str(formData, "accountHolder"),
    branch: str(formData, "branch"),
    isActive: checkboxStr(formData, "isActive"),
  };

  const parsed = bankAccountFormSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    await createBankAccount(parsed.data, clientIp(await headers()));
  } catch (error) {
    return handleBankError(error, values);
  }

  revalidatePath("/admin/pembayaran");
  revalidatePath("/akun/order");
  return {
    status: "success",
    message: "Rekening tujuan transfer berhasil ditambahkan.",
    savedAt: Date.now(),
  };
}

export async function updateBankAccountAction(
  bankId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(BANK_MANAGERS, "/admin/pembayaran");

  const values = {
    bankName: str(formData, "bankName"),
    accountNumber: str(formData, "accountNumber"),
    accountHolder: str(formData, "accountHolder"),
    branch: str(formData, "branch"),
    isActive: checkboxStr(formData, "isActive"),
  };

  const parsed = bankAccountFormSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    await updateBankAccount(bankId, parsed.data, clientIp(await headers()));
  } catch (error) {
    return handleBankError(error, values);
  }

  revalidatePath("/admin/pembayaran");
  revalidatePath("/akun/order");
  return {
    status: "success",
    message: "Data rekening tujuan transfer diperbarui.",
    savedAt: Date.now(),
  };
}

export async function deleteBankAccountAction(
  bankId: string,
): Promise<{ ok: boolean; message?: string }> {
  await requireRole(BANK_MANAGERS, "/admin/pembayaran");

  try {
    await deleteBankAccount(bankId, clientIp(await headers()));
  } catch (error) {
    if (error instanceof BankAccountError) return { ok: false, message: error.message };
    return { ok: false, message: "Rekening gagal dihapus." };
  }

  revalidatePath("/admin/pembayaran");
  revalidatePath("/akun/order");
  return { ok: true };
}
