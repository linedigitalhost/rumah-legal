"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { uploadLimitBytes } from "@/lib/files";
import { idleOrderFormState, type OrderFormActionState } from "@/lib/validation/order-form";
import { documentService } from "@/server/services/document.service";
import { OrderError, requireOrderActor } from "@/server/services/order.service";
import {
  createClientDraft,
  saveOrderForm,
  submitClientOrder,
} from "@/server/services/order-form.service";

const ORDER_PATH = "/akun/order/baru";

function extractStringEntries(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, val] of formData.entries()) {
    if (typeof val === "string" && key !== "intent" && !key.startsWith("$ACTION")) {
      values[key] = val.replace(/\r\n/g, "\n");
    }
  }
  return values;
}

export async function createDraftAction(
  packageId: string,
  _prev: OrderFormActionState,
): Promise<OrderFormActionState> {
  void _prev;
  await requireOrderActor();

  let orderId: string;
  try {
    const order = await createClientDraft(packageId);
    orderId = order.id;
  } catch (error) {
    if (error instanceof OrderError) {
      return { status: "error", message: error.message };
    }
    console.error("[order-form] buat draf gagal:", error instanceof Error ? error.message : error);
    return { status: "error", message: "Gagal membuat draf order. Silakan coba lagi." };
  }

  revalidatePath("/akun");
  revalidatePath(ORDER_PATH);
  redirect(`${ORDER_PATH}?draf=${encodeURIComponent(orderId)}&langkah=formulir`);
}

export async function saveOrderFormAction(
  orderId: string,
  _prev: OrderFormActionState,
  formData: FormData,
): Promise<OrderFormActionState> {
  void _prev;
  await requireOrderActor();

  const intent = String(formData.get("intent") ?? "stay");
  const values = extractStringEntries(formData);

  try {
    const result = await saveOrderForm(orderId, values);
    if (!result.ok) {
      return {
        status: "error",
        message: "Periksa kembali isian formulir yang ditandai.",
        errors: result.errors,
        values,
      };
    }
  } catch (error) {
    if (error instanceof OrderError) {
      return { status: "error", message: error.message, values };
    }
    console.error(
      "[order-form] simpan formulir gagal:",
      error instanceof Error ? error.message : error,
    );
    return {
      status: "error",
      message: "Terjadi gangguan saat menyimpan formulir. Silakan coba lagi.",
      values,
    };
  }

  revalidatePath("/akun");
  revalidatePath("/akun/order", "layout");
  if (intent === "next") {
    redirect(`${ORDER_PATH}?draf=${encodeURIComponent(orderId)}&langkah=dokumen`);
  }

  return {
    status: "success",
    message:
      intent === "revision"
        ? "Perubahan data formulir tersimpan."
        : "Data formulir tersimpan sebagai draf.",
    values,
  };
}

export async function uploadRequirementAction(
  orderId: string,
  requirementId: string,
  _prev: OrderFormActionState,
  formData: FormData,
): Promise<OrderFormActionState> {
  void _prev;
  await requireOrderActor();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Pilih file dokumen terlebih dahulu." };
  }

  const limit = uploadLimitBytes(process.env.UPLOAD_MAX_MB);
  if (file.size > limit) {
    return {
      status: "error",
      message: `Ukuran file maksimal ${limit / 1024 / 1024} MB.`,
    };
  }

  try {
    const data = new Uint8Array(await file.arrayBuffer());
    await documentService.upload({
      orderId,
      kind: "REQUIREMENT",
      requirementId,
      fileName: file.name,
      data,
    });
  } catch (error) {
    if (error instanceof OrderError) {
      return { status: "error", message: error.message };
    }
    console.error(
      "[order-form] unggah dokumen gagal:",
      error instanceof Error ? error.message : error,
    );
    return { status: "error", message: "Gagal mengunggah dokumen. Silakan coba lagi." };
  }

  revalidatePath("/akun/order", "layout");
  return { status: "success", message: "Dokumen berhasil diunggah." };
}

export async function archiveRequirementAction(
  _orderId: string,
  documentId: string,
  _prev: OrderFormActionState,
): Promise<OrderFormActionState> {
  void _orderId;
  void _prev;
  await requireOrderActor();

  try {
    await documentService.archive(documentId);
  } catch (error) {
    if (error instanceof OrderError) {
      return { status: "error", message: error.message };
    }
    console.error(
      "[order-form] arsip dokumen gagal:",
      error instanceof Error ? error.message : error,
    );
    return { status: "error", message: "Gagal menghapus dokumen. Silakan coba lagi." };
  }

  revalidatePath("/akun/order", "layout");
  return idleOrderFormState;
}

export async function submitOrderAction(
  orderId: string,
  _prev: OrderFormActionState,
): Promise<OrderFormActionState> {
  void _prev;
  await requireOrderActor();

  try {
    await submitClientOrder(orderId);
  } catch (error) {
    if (error instanceof OrderError) {
      return { status: "error", message: error.message };
    }
    console.error(
      "[order-form] ajukan order gagal:",
      error instanceof Error ? error.message : error,
    );
    return { status: "error", message: "Gagal mengajukan order. Silakan coba lagi." };
  }

  revalidatePath("/akun");
  revalidatePath(ORDER_PATH);
  redirect(`${ORDER_PATH}?draf=${encodeURIComponent(orderId)}&terkirim=1`);
}
