"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";

import { faqSchema, teamMemberSchema, testimonialSchema } from "@/lib/validation/content";
import { serviceFieldErrors, type ServiceFormState } from "@/lib/validation/service";
import { requireRole } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import { CONTENT_TAG } from "@/server/services/content";
import {
  CONTENT_MANAGERS,
  ContentAdminError,
  createFaq,
  createTeamMember,
  createTestimonial,
  deleteFaq,
  deleteTeamMember,
  deleteTestimonial,
  updateFaq,
  updateTeamMember,
  updateTestimonial,
} from "@/server/services/content-admin.service";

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

function handleContentError(error: unknown, values?: Record<string, string>): ServiceFormState {
  if (error instanceof ContentAdminError) {
    return {
      status: "error",
      message: error.message,
      errors: error.field ? { [error.field]: error.message } : undefined,
      values,
    };
  }
  console.error("[admin/konten] operasi gagal:", error);
  return {
    status: "error",
    message: "Terjadi gangguan di sisi kami. Perubahan belum disimpan, silakan coba lagi.",
    values,
  };
}

function invalidateSiteContent() {
  updateTag(CONTENT_TAG);
  revalidatePath("/admin/konten/testimoni");
  revalidatePath("/admin/konten/tim");
  revalidatePath("/admin/konten/faq");
  revalidatePath("/");
  revalidatePath("/tentang");
  revalidatePath("/faq");
}

// ─────────────────────────────────────────────────────────────
// TESTIMONI
// ─────────────────────────────────────────────────────────────

export async function createTestimonialAction(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(CONTENT_MANAGERS, "/admin/konten/testimoni");

  const values = {
    clientName: str(formData, "clientName"),
    clientRole: str(formData, "clientRole"),
    quote: str(formData, "quote"),
    rating: str(formData, "rating"),
    photoId: str(formData, "photoId"),
    sortOrder: str(formData, "sortOrder"),
    isActive: checkboxStr(formData, "isActive"),
  };

  const parsed = testimonialSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    await createTestimonial(parsed.data, clientIp(await headers()));
  } catch (error) {
    return handleContentError(error, values);
  }

  invalidateSiteContent();
  return {
    status: "success",
    message: "Testimoni baru berhasil ditambahkan.",
    savedAt: Date.now(),
  };
}

export async function updateTestimonialAction(
  id: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(CONTENT_MANAGERS, "/admin/konten/testimoni");

  const values = {
    clientName: str(formData, "clientName"),
    clientRole: str(formData, "clientRole"),
    quote: str(formData, "quote"),
    rating: str(formData, "rating"),
    photoId: str(formData, "photoId"),
    sortOrder: str(formData, "sortOrder"),
    isActive: checkboxStr(formData, "isActive"),
  };

  const parsed = testimonialSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    await updateTestimonial(id, parsed.data, clientIp(await headers()));
  } catch (error) {
    return handleContentError(error, values);
  }

  invalidateSiteContent();
  return {
    status: "success",
    message: "Testimoni telah diperbarui.",
    savedAt: Date.now(),
  };
}

export async function deleteTestimonialAction(
  id: string,
): Promise<{ ok: boolean; message?: string }> {
  await requireRole(CONTENT_MANAGERS, "/admin/konten/testimoni");

  try {
    await deleteTestimonial(id, clientIp(await headers()));
  } catch (error) {
    if (error instanceof ContentAdminError) return { ok: false, message: error.message };
    return { ok: false, message: "Testimoni gagal dihapus." };
  }

  invalidateSiteContent();
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// TIM
// ─────────────────────────────────────────────────────────────

export async function createTeamMemberAction(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(CONTENT_MANAGERS, "/admin/konten/tim");

  const values = {
    name: str(formData, "name"),
    position: str(formData, "position"),
    bio: str(formData, "bio"),
    photoId: str(formData, "photoId"),
    sortOrder: str(formData, "sortOrder"),
    isActive: checkboxStr(formData, "isActive"),
  };

  const parsed = teamMemberSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    await createTeamMember(parsed.data, clientIp(await headers()));
  } catch (error) {
    return handleContentError(error, values);
  }

  invalidateSiteContent();
  return {
    status: "success",
    message: "Anggota tim berhasil ditambahkan.",
    savedAt: Date.now(),
  };
}

export async function updateTeamMemberAction(
  id: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(CONTENT_MANAGERS, "/admin/konten/tim");

  const values = {
    name: str(formData, "name"),
    position: str(formData, "position"),
    bio: str(formData, "bio"),
    photoId: str(formData, "photoId"),
    sortOrder: str(formData, "sortOrder"),
    isActive: checkboxStr(formData, "isActive"),
  };

  const parsed = teamMemberSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    await updateTeamMember(id, parsed.data, clientIp(await headers()));
  } catch (error) {
    return handleContentError(error, values);
  }

  invalidateSiteContent();
  return {
    status: "success",
    message: "Data anggota tim telah diperbarui.",
    savedAt: Date.now(),
  };
}

export async function deleteTeamMemberAction(
  id: string,
): Promise<{ ok: boolean; message?: string }> {
  await requireRole(CONTENT_MANAGERS, "/admin/konten/tim");

  try {
    await deleteTeamMember(id, clientIp(await headers()));
  } catch (error) {
    if (error instanceof ContentAdminError) return { ok: false, message: error.message };
    return { ok: false, message: "Anggota tim gagal dihapus." };
  }

  invalidateSiteContent();
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
// FAQ
// ─────────────────────────────────────────────────────────────

export async function createFaqAction(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(CONTENT_MANAGERS, "/admin/konten/faq");

  const values = {
    question: str(formData, "question"),
    answer: str(formData, "answer"),
    categoryId: str(formData, "categoryId"),
    sortOrder: str(formData, "sortOrder"),
    isActive: checkboxStr(formData, "isActive"),
  };

  const parsed = faqSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    await createFaq(parsed.data, clientIp(await headers()));
  } catch (error) {
    return handleContentError(error, values);
  }

  invalidateSiteContent();
  return {
    status: "success",
    message: "Pertanyaan FAQ baru berhasil ditambahkan.",
    savedAt: Date.now(),
  };
}

export async function updateFaqAction(
  id: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(CONTENT_MANAGERS, "/admin/konten/faq");

  const values = {
    question: str(formData, "question"),
    answer: str(formData, "answer"),
    categoryId: str(formData, "categoryId"),
    sortOrder: str(formData, "sortOrder"),
    isActive: checkboxStr(formData, "isActive"),
  };

  const parsed = faqSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    await updateFaq(id, parsed.data, clientIp(await headers()));
  } catch (error) {
    return handleContentError(error, values);
  }

  invalidateSiteContent();
  return {
    status: "success",
    message: "Pertanyaan FAQ telah diperbarui.",
    savedAt: Date.now(),
  };
}

export async function deleteFaqAction(id: string): Promise<{ ok: boolean; message?: string }> {
  await requireRole(CONTENT_MANAGERS, "/admin/konten/faq");

  try {
    await deleteFaq(id, clientIp(await headers()));
  } catch (error) {
    if (error instanceof ContentAdminError) return { ok: false, message: error.message };
    return { ok: false, message: "Pertanyaan FAQ gagal dihapus." };
  }

  invalidateSiteContent();
  return { ok: true };
}
