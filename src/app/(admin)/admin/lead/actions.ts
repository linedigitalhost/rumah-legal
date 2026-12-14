"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  type LeadAdminFormState,
  leadFieldErrors,
  leadUpdateSchema,
  manualLeadSchema,
} from "@/lib/validation/lead";
import { requireRole } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import {
  createManualLead,
  LEAD_MANAGERS,
  LeadServiceError,
  updateLead,
} from "@/server/services/lead-admin.service";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "");
}

function invalid(
  errors: Record<string, string>,
  values?: Record<string, string>,
): LeadAdminFormState {
  return {
    status: "error",
    message: "Periksa kembali isian yang ditandai.",
    errors,
    values,
  };
}

function handleLeadError(error: unknown, values?: Record<string, string>): LeadAdminFormState {
  if (error instanceof LeadServiceError) {
    return {
      status: "error",
      message: error.message,
      errors: error.field ? { [error.field]: error.message } : undefined,
      values,
    };
  }
  console.error("[admin/lead] operasi gagal:", error);
  return {
    status: "error",
    message: "Terjadi gangguan di sisi kami. Perubahan belum disimpan, silakan coba lagi.",
    values,
  };
}

export async function updateLeadAction(
  leadId: string,
  prev: LeadAdminFormState,
  formData: FormData,
): Promise<LeadAdminFormState> {
  void prev;
  await requireRole(LEAD_MANAGERS, "/admin/lead");

  const values = {
    status: str(formData, "status"),
    assigneeId: str(formData, "assigneeId"),
  };

  const parsed = leadUpdateSchema.safeParse(values);
  if (!parsed.success) return invalid(leadFieldErrors(parsed.error), values);

  let changed = false;
  try {
    const ip = clientIp(await headers());
    const result = await updateLead(leadId, parsed.data, ip);
    changed = result.changed;
  } catch (error) {
    return handleLeadError(error, values);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/lead");
  revalidatePath(`/admin/lead/${leadId}`);

  return {
    status: "success",
    message: changed
      ? "Status dan penanggung jawab lead berhasil diperbarui."
      : "Tidak ada perubahan untuk disimpan.",
  };
}

export async function createManualLeadAction(
  prev: LeadAdminFormState,
  formData: FormData,
): Promise<LeadAdminFormState> {
  void prev;
  await requireRole(LEAD_MANAGERS, "/admin/lead");

  const values = {
    name: str(formData, "name"),
    phone: str(formData, "phone"),
    email: str(formData, "email"),
    serviceInterest: str(formData, "serviceInterest"),
    source: str(formData, "source"),
    status: str(formData, "status"),
    assigneeId: str(formData, "assigneeId"),
    message: str(formData, "message"),
    consent: formData.get("consent") ? "on" : "",
  };

  const parsed = manualLeadSchema.safeParse(values);
  if (!parsed.success) return invalid(leadFieldErrors(parsed.error), values);

  let createdId: string;
  try {
    const ip = clientIp(await headers());
    const created = await createManualLead(parsed.data, ip);
    createdId = created.id;
  } catch (error) {
    return handleLeadError(error, values);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/lead");
  redirect(`/admin/lead/${createdId}?dibuat=1`);
}
