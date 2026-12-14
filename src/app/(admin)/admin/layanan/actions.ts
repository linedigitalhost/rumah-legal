"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  categorySchema,
  packageSchema,
  requirementSchema,
  type ServiceFormState,
  serviceFieldErrors,
} from "@/lib/validation/service";
import { requireRole } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import { CATALOG_TAG } from "@/server/services/catalog";
import {
  CATALOG_MANAGERS,
  CatalogServiceError,
  createPackage,
  createRequirement,
  deleteRequirement,
  togglePackageActive,
  updateCategory,
  updatePackage,
  updateRequirement,
} from "@/server/services/catalog-admin.service";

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

function handleServiceError(error: unknown, values?: Record<string, string>): ServiceFormState {
  if (error instanceof CatalogServiceError) {
    return {
      status: "error",
      message: error.message,
      errors: error.field ? { [error.field]: error.message } : undefined,
      values,
    };
  }
  console.error("[admin/layanan] operasi gagal:", error);
  return {
    status: "error",
    message: "Terjadi gangguan di sisi kami. Perubahan belum disimpan, silakan coba lagi.",
    values,
  };
}

export async function updateCategoryAction(
  categoryId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const actor = await requireRole(CATALOG_MANAGERS, "/admin/layanan");
  void actor;
  const values = {
    name: str(formData, "name"),
    slug: str(formData, "slug"),
    kbli: str(formData, "kbli"),
    summary: str(formData, "summary"),
    description: str(formData, "description"),
    icon: str(formData, "icon"),
    sortOrder: str(formData, "sortOrder"),
    isActive: checkboxStr(formData, "isActive"),
  };

  const parsed = categorySchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    const ip = clientIp(await headers());
    await updateCategory(categoryId, parsed.data, ip);
  } catch (error) {
    return handleServiceError(error, values);
  }

  updateTag(CATALOG_TAG);
  return {
    status: "success",
    message: "Perubahan kategori disimpan dan katalog publik telah diperbarui.",
  };
}

function readPackageValues(formData: FormData) {
  return {
    categoryId: str(formData, "categoryId"),
    name: str(formData, "name"),
    slug: str(formData, "slug"),
    summary: str(formData, "summary"),
    description: str(formData, "description"),
    priceFrom: str(formData, "priceFrom"),
    priceNote: str(formData, "priceNote"),
    estimatedDays: str(formData, "estimatedDays"),
    sortOrder: str(formData, "sortOrder"),
    isFeatured: checkboxStr(formData, "isFeatured"),
    isActive: checkboxStr(formData, "isActive"),
  };
}

export async function createPackageAction(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const actor = await requireRole(CATALOG_MANAGERS, "/admin/layanan");
  void actor;
  const values = readPackageValues(formData);

  const parsed = packageSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  let createdId: string;
  try {
    const ip = clientIp(await headers());
    const created = await createPackage(parsed.data, ip);
    createdId = created.id;
  } catch (error) {
    return handleServiceError(error, values);
  }

  updateTag(CATALOG_TAG);
  redirect(`/admin/layanan/paket/${createdId}?dibuat=1`);
}

export async function updatePackageAction(
  packageId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const actor = await requireRole(CATALOG_MANAGERS, "/admin/layanan");
  void actor;
  const values = readPackageValues(formData);

  const parsed = packageSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    const ip = clientIp(await headers());
    await updatePackage(packageId, parsed.data, ip);
  } catch (error) {
    return handleServiceError(error, values);
  }

  updateTag(CATALOG_TAG);
  return {
    status: "success",
    message: "Perubahan paket disimpan dan katalog publik telah diperbarui.",
  };
}

export async function togglePackageActiveAction(
  packageId: string,
  prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  void prev;
  void formData;
  const actor = await requireRole(CATALOG_MANAGERS, "/admin/layanan");
  void actor;

  let nextActive: boolean;
  try {
    const ip = clientIp(await headers());
    const updated = await togglePackageActive(packageId, ip);
    nextActive = updated.isActive;
  } catch (error) {
    return handleServiceError(error);
  }

  updateTag(CATALOG_TAG);
  return {
    status: "success",
    message: nextActive ? "Paket diaktifkan." : "Paket dinonaktifkan.",
  };
}

function readRequirementValues(formData: FormData) {
  const mimes = formData.getAll("acceptedMime").map(String);
  return {
    raw: {
      label: str(formData, "label"),
      description: str(formData, "description"),
      isRequired: checkboxStr(formData, "isRequired"),
      acceptedMime: mimes,
      maxFiles: str(formData, "maxFiles"),
      sortOrder: str(formData, "sortOrder"),
    },
    values: {
      label: str(formData, "label"),
      description: str(formData, "description"),
      isRequired: checkboxStr(formData, "isRequired"),
      acceptedMime: mimes.join(","),
      maxFiles: str(formData, "maxFiles"),
      sortOrder: str(formData, "sortOrder"),
    },
  };
}

export async function createRequirementAction(
  packageId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const actor = await requireRole(CATALOG_MANAGERS, "/admin/layanan");
  void actor;
  const { raw, values } = readRequirementValues(formData);

  const parsed = requirementSchema.safeParse(raw);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    const ip = clientIp(await headers());
    await createRequirement(packageId, parsed.data, ip);
  } catch (error) {
    return handleServiceError(error, values);
  }

  updateTag(CATALOG_TAG);
  return {
    status: "success",
    message: "Syarat dokumen ditambahkan dan katalog publik telah diperbarui.",
    savedAt: Date.now(),
  };
}

export async function updateRequirementAction(
  requirementId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const actor = await requireRole(CATALOG_MANAGERS, "/admin/layanan");
  void actor;
  const { raw, values } = readRequirementValues(formData);

  const parsed = requirementSchema.safeParse(raw);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    const ip = clientIp(await headers());
    await updateRequirement(requirementId, parsed.data, ip);
  } catch (error) {
    return handleServiceError(error, values);
  }

  updateTag(CATALOG_TAG);
  return {
    status: "success",
    message: "Syarat dokumen diperbarui dan katalog publik telah diperbarui.",
    savedAt: Date.now(),
  };
}

export async function deleteRequirementAction(
  requirementId: string,
  prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  void prev;
  void formData;
  const actor = await requireRole(CATALOG_MANAGERS, "/admin/layanan");
  void actor;

  try {
    const ip = clientIp(await headers());
    await deleteRequirement(requirementId, ip);
  } catch (error) {
    return handleServiceError(error);
  }

  updateTag(CATALOG_TAG);
  return {
    status: "success",
    message: "Syarat dokumen dihapus dan katalog publik telah diperbarui.",
  };
}
