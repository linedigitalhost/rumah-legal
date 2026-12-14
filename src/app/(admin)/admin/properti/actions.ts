"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { PROPERTIES_TAG } from "@/lib/cache-tags";
import {
  propertyImageCreateSchema,
  propertyImageUpdateSchema,
  propertySchema,
} from "@/lib/validation/property";
import { serviceFieldErrors, type ServiceFormState } from "@/lib/validation/service";
import { requireRole } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import {
  addPropertyImage,
  createProperty,
  PROPERTY_MANAGERS,
  PropertyServiceError,
  removePropertyImage,
  setPropertyPublished,
  updateProperty,
  updatePropertyImage,
} from "@/server/services/property-admin.service";
import {
  deleteUnusedPublicImages,
  PublicFileError,
  uploadPublicImage,
} from "@/server/services/public-file.service";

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

function handlePropertyError(error: unknown, values?: Record<string, string>): ServiceFormState {
  if (error instanceof PropertyServiceError) {
    return {
      status: "error",
      message: error.message,
      errors: error.field ? { [error.field]: error.message } : undefined,
      values,
    };
  }
  console.error("[admin/properti] operasi gagal:", error);
  return {
    status: "error",
    message: "Terjadi gangguan di sisi kami. Perubahan belum disimpan, silakan coba lagi.",
    values,
  };
}

function revalidatePropertyCaches(propertyId?: string) {
  updateTag(PROPERTIES_TAG);
  revalidatePath("/admin/properti");
  if (propertyId) revalidatePath(`/admin/properti/${propertyId}`);
  revalidatePath("/properti");
  revalidatePath("/sitemap.xml");
}

function extractPropertyValues(formData: FormData) {
  return {
    title: str(formData, "title"),
    slug: str(formData, "slug"),
    description: str(formData, "description"),
    listingType: str(formData, "listingType"),
    propertyType: str(formData, "propertyType"),
    status: str(formData, "status"),
    price: str(formData, "price"),
    pricePeriod: str(formData, "pricePeriod"),
    city: str(formData, "city"),
    district: str(formData, "district"),
    address: str(formData, "address"),
    landAreaM2: str(formData, "landAreaM2"),
    buildingAreaM2: str(formData, "buildingAreaM2"),
    bedrooms: str(formData, "bedrooms"),
    bathrooms: str(formData, "bathrooms"),
    certificate: str(formData, "certificate"),
    latitude: str(formData, "latitude"),
    longitude: str(formData, "longitude"),
    isFeatured: checkboxStr(formData, "isFeatured"),
  };
}

export async function createPropertyAction(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(PROPERTY_MANAGERS, "/admin/properti/baru");

  const values = extractPropertyValues(formData);
  const publishNow = str(formData, "intent") === "publish";
  const parsed = propertySchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  let createdId: string;
  try {
    const ip = clientIp(await headers());
    const created = await createProperty(parsed.data, publishNow, ip);
    createdId = created.id;
  } catch (error) {
    return handlePropertyError(error, values);
  }

  revalidatePropertyCaches(createdId);
  redirect(`/admin/properti/${createdId}?dibuat=1`);
}

export async function updatePropertyAction(
  propertyId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(PROPERTY_MANAGERS, "/admin/properti");

  const values = extractPropertyValues(formData);
  const intentRaw = str(formData, "intent");
  const publishIntent =
    intentRaw === "publish" ? "publish" : intentRaw === "draft" ? "draft" : "keep";

  const parsed = propertySchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  let updatedPublished = false;
  try {
    const ip = clientIp(await headers());
    const updated = await updateProperty(propertyId, parsed.data, publishIntent, ip);
    updatedPublished = updated.isPublished;
  } catch (error) {
    return handlePropertyError(error, values);
  }

  revalidatePropertyCaches(propertyId);
  return {
    status: "success",
    message:
      publishIntent === "publish"
        ? "Listing properti disimpan dan diterbitkan."
        : publishIntent === "draft"
          ? "Listing properti disimpan dan ditarik ke draf."
          : updatedPublished
            ? "Perubahan listing properti telah disimpan."
            : "Draf properti telah disimpan.",
    savedAt: Date.now(),
  };
}

export async function togglePropertyPublishAction(
  propertyId: string,
  nextPublished: boolean,
): Promise<{ ok: boolean; message?: string }> {
  await requireRole(PROPERTY_MANAGERS, "/admin/properti");

  try {
    const ip = clientIp(await headers());
    await setPropertyPublished(propertyId, nextPublished, ip);
  } catch (error) {
    if (error instanceof PropertyServiceError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: "Status publikasi properti gagal diperbarui." };
  }

  revalidatePropertyCaches(propertyId);
  return { ok: true };
}

export async function uploadAndAddPropertyImageAction(
  propertyId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(PROPERTY_MANAGERS, `/admin/properti/${propertyId}`);

  const fileEntry = formData.get("file");
  const altText = str(formData, "alt");

  if (!(fileEntry instanceof File) || fileEntry.size === 0) {
    return invalid({ file: "Pilih gambar JPG atau PNG terlebih dahulu." }, { alt: altText });
  }

  let uploadedId: string | null = null;
  try {
    const ip = clientIp(await headers());
    const uploaded = await uploadPublicImage({
      fileName: fileEntry.name,
      data: new Uint8Array(await fileEntry.arrayBuffer()),
      ipAddress: ip,
    });

    uploadedId = uploaded.id;

    const parsed = propertyImageCreateSchema.safeParse({
      fileId: uploaded.id,
      alt: altText,
    });
    if (!parsed.success) {
      await deleteUnusedPublicImages([uploadedId]);
      return invalid(serviceFieldErrors(parsed.error), { alt: altText });
    }

    await addPropertyImage(propertyId, parsed.data, ip);
  } catch (error) {
    // Galeri penuh atau properti tidak ada: jangan tinggalkan gambar publik tanpa pemilik.
    await deleteUnusedPublicImages([uploadedId]);
    if (error instanceof PublicFileError) {
      return invalid({ file: error.message }, { alt: altText });
    }
    return handlePropertyError(error, { alt: altText });
  }

  revalidatePropertyCaches(propertyId);
  return {
    status: "success",
    message: "Foto WebP berhasil ditambahkan ke galeri properti.",
    savedAt: Date.now(),
  };
}

export async function updatePropertyImageAction(
  propertyId: string,
  imageId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(PROPERTY_MANAGERS, `/admin/properti/${propertyId}`);

  const values = {
    alt: str(formData, "alt"),
    sortOrder: str(formData, "sortOrder"),
  };

  const parsed = propertyImageUpdateSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    const ip = clientIp(await headers());
    await updatePropertyImage(propertyId, imageId, parsed.data, ip);
  } catch (error) {
    return handlePropertyError(error, values);
  }

  revalidatePropertyCaches(propertyId);
  return {
    status: "success",
    message: "Urutan & keterangan foto telah diperbarui.",
    savedAt: Date.now(),
  };
}

export async function removePropertyImageAction(
  propertyId: string,
  imageId: string,
): Promise<{ ok: boolean; message?: string }> {
  await requireRole(PROPERTY_MANAGERS, `/admin/properti/${propertyId}`);

  try {
    const ip = clientIp(await headers());
    await removePropertyImage(propertyId, imageId, ip);
  } catch (error) {
    if (error instanceof PropertyServiceError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: "Foto gagal dihapus dari galeri." };
  }

  revalidatePropertyCaches(propertyId);
  return { ok: true };
}
