"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  createStaffUserSchema,
  type UserAdminFormState,
  updateUserSchema,
  userFieldErrors,
} from "@/lib/validation/user";
import { requireRole } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import {
  createStaffUser,
  revokeUserSessions,
  sendUserPasswordReset,
  updateAdminUser,
  USER_MANAGERS,
  UserServiceError,
} from "@/server/services/user-admin.service";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "");
}

function invalid(
  errors: Record<string, string>,
  values?: Record<string, string>,
): UserAdminFormState {
  return {
    status: "error",
    message: "Periksa kembali isian yang ditandai.",
    errors,
    values,
  };
}

function handleUserError(error: unknown, values?: Record<string, string>): UserAdminFormState {
  if (error instanceof UserServiceError) {
    return {
      status: "error",
      message: error.message,
      errors: error.field ? { [error.field]: error.message } : undefined,
      values,
    };
  }
  console.error("[admin/pengguna] operasi gagal:", error);
  return {
    status: "error",
    message: "Terjadi gangguan di sisi kami. Perubahan belum disimpan, silakan coba lagi.",
    values,
  };
}

export async function createStaffUserAction(
  prev: UserAdminFormState,
  formData: FormData,
): Promise<UserAdminFormState> {
  void prev;
  await requireRole(USER_MANAGERS, "/admin/pengguna");

  const values = {
    name: str(formData, "name"),
    email: str(formData, "email"),
    phone: str(formData, "phone"),
    role: str(formData, "role"),
  };

  const parsed = createStaffUserSchema.safeParse(values);
  if (!parsed.success) return invalid(userFieldErrors(parsed.error), values);

  let created: { id: string; resetSent: boolean };
  try {
    const reqHeaders = await headers();
    created = await createStaffUser(parsed.data, reqHeaders, clientIp(reqHeaders));
  } catch (error) {
    return handleUserError(error, values);
  }

  revalidatePath("/admin/pengguna");
  redirect(`/admin/pengguna/${created.id}?dibuat=${created.resetSent ? "1" : "tanpa-email"}`);
}

export async function updateUserAction(
  userId: string,
  prev: UserAdminFormState,
  formData: FormData,
): Promise<UserAdminFormState> {
  void prev;
  await requireRole(USER_MANAGERS, "/admin/pengguna");

  const values = {
    name: str(formData, "name"),
    phone: str(formData, "phone"),
    role: str(formData, "role"),
    isActive: formData.get("isActive") ? "on" : "",
  };

  const parsed = updateUserSchema.safeParse(values);
  if (!parsed.success) return invalid(userFieldErrors(parsed.error), values);

  let changed = false;
  try {
    const ip = clientIp(await headers());
    const result = await updateAdminUser(userId, parsed.data, ip);
    changed = result.changed;
  } catch (error) {
    return handleUserError(error, values);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/pengguna");
  revalidatePath(`/admin/pengguna/${userId}`);

  return {
    status: "success",
    message: changed
      ? "Data dan peran pengguna berhasil diperbarui."
      : "Tidak ada perubahan untuk disimpan.",
  };
}

export async function sendPasswordResetAction(
  userId: string,
  prev: UserAdminFormState,
  formData: FormData,
): Promise<UserAdminFormState> {
  void prev;
  void formData;
  await requireRole(USER_MANAGERS, "/admin/pengguna");

  try {
    const reqHeaders = await headers();
    await sendUserPasswordReset(userId, reqHeaders, clientIp(reqHeaders));
  } catch (error) {
    return handleUserError(error);
  }

  revalidatePath(`/admin/pengguna/${userId}`);
  return {
    status: "success",
    message: "Tautan penyetelan kata sandi telah dikirim ke email pengguna (berlaku 1 jam).",
  };
}

export async function revokeSessionsAction(
  userId: string,
  prev: UserAdminFormState,
  formData: FormData,
): Promise<UserAdminFormState> {
  void prev;
  void formData;
  await requireRole(USER_MANAGERS, "/admin/pengguna");

  let count = 0;
  try {
    const ip = clientIp(await headers());
    count = await revokeUserSessions(userId, ip);
  } catch (error) {
    return handleUserError(error);
  }

  revalidatePath(`/admin/pengguna/${userId}`);
  return {
    status: "success",
    message:
      count > 0
        ? `${count} sesi aktif pengguna telah dicabut.`
        : "Tidak ada sesi aktif untuk dicabut.",
  };
}
