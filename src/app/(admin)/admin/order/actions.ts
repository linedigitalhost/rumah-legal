"use server";

import { revalidatePath } from "next/cache";

import { uploadLimitBytes } from "@/lib/files";
import {
  idleOrderAdminState,
  orderAssignSchema,
  type OrderAdminActionState,
  orderInternalNoteSchema,
  transitionSchema,
} from "@/lib/validation/order";
import { requireRole } from "@/server/auth/session";
import { documentService } from "@/server/services/document.service";
import { OrderError, orderService } from "@/server/services/order.service";
import {
  addInternalOrderNote,
  assignAdminOrder,
  ORDER_ASSIGNERS,
  ORDER_NOTE_AUTHORS,
  ORDER_VIEWERS,
} from "@/server/services/order-admin.service";

function revalidateOrderRoutes(orderId: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/order");
  revalidatePath(`/admin/order/${orderId}`);
  revalidatePath("/akun");
  revalidatePath("/akun/order", "layout");
}

function mapError(error: unknown, fallback: string): OrderAdminActionState {
  if (error instanceof OrderError) {
    return { status: "error", message: error.message };
  }
  console.error("[admin/order] operasi gagal:", error instanceof Error ? error.message : error);
  return { status: "error", message: fallback };
}

export async function assignOrderAction(
  orderId: string,
  _prev: OrderAdminActionState,
  formData: FormData,
): Promise<OrderAdminActionState> {
  void _prev;
  await requireRole(ORDER_ASSIGNERS, `/admin/order/${orderId}`);

  const parsed = orderAssignSchema.safeParse({
    assigneeId: String(formData.get("assigneeId") ?? ""),
  });
  if (!parsed.success) {
    return { status: "error", message: "Pilihan penanggung jawab tidak valid." };
  }

  let changed = false;
  try {
    const result = await assignAdminOrder(orderId, parsed.data.assigneeId);
    changed = result.changed;
  } catch (error) {
    return mapError(error, "Gagal memperbarui penanggung jawab order.");
  }

  revalidateOrderRoutes(orderId);
  return {
    status: "success",
    message: changed
      ? "Penanggung jawab order berhasil diperbarui."
      : "Tidak ada perubahan penanggung jawab.",
  };
}

export async function transitionAdminOrderAction(
  orderId: string,
  _prev: OrderAdminActionState,
  formData: FormData,
): Promise<OrderAdminActionState> {
  void _prev;
  await requireRole(ORDER_VIEWERS, `/admin/order/${orderId}`);

  const parsed = transitionSchema.safeParse({
    orderId,
    to: String(formData.get("to") ?? ""),
    note: String(formData.get("note") ?? "").replace(/\r\n/g, "\n"),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      status: "error",
      message: issue?.message ?? "Periksa kembali status dan catatan yang diisi.",
    };
  }

  try {
    await orderService.transition(parsed.data);
  } catch (error) {
    return mapError(error, "Gagal mengubah status order.");
  }

  revalidateOrderRoutes(orderId);
  return { status: "success", message: "Status order berhasil diperbarui." };
}

export async function addInternalNoteAction(
  orderId: string,
  _prev: OrderAdminActionState,
  formData: FormData,
): Promise<OrderAdminActionState> {
  void _prev;
  await requireRole(ORDER_NOTE_AUTHORS, `/admin/order/${orderId}`);

  const parsed = orderInternalNoteSchema.safeParse({
    body: String(formData.get("body") ?? "").replace(/\r\n/g, "\n"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Periksa kembali isi catatan internal.",
      errors: { body: parsed.error.issues[0]?.message ?? "Catatan wajib diisi." },
    };
  }

  try {
    await addInternalOrderNote(orderId, parsed.data.body);
  } catch (error) {
    return mapError(error, "Gagal menyimpan catatan internal.");
  }

  revalidateOrderRoutes(orderId);
  return { status: "success", message: "Catatan internal ditambahkan." };
}

export async function uploadResultDocumentAction(
  orderId: string,
  _prev: OrderAdminActionState,
  formData: FormData,
): Promise<OrderAdminActionState> {
  void _prev;
  await requireRole(ORDER_NOTE_AUTHORS, `/admin/order/${orderId}`);

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Pilih file dokumen hasil terlebih dahulu." };
  }
  const limit = uploadLimitBytes(process.env.UPLOAD_MAX_MB);
  if (file.size > limit) {
    return { status: "error", message: `Ukuran file maksimal ${limit / 1024 / 1024} MB.` };
  }

  try {
    const data = new Uint8Array(await file.arrayBuffer());
    await documentService.upload({
      orderId,
      kind: "RESULT",
      fileName: file.name,
      data,
    });
  } catch (error) {
    return mapError(error, "Gagal mengunggah dokumen hasil.");
  }

  revalidateOrderRoutes(orderId);
  return { status: "success", message: "Dokumen hasil berhasil diunggah." };
}

export async function archiveResultDocumentAction(
  orderId: string,
  documentId: string,
  _prev: OrderAdminActionState,
): Promise<OrderAdminActionState> {
  void _prev;
  await requireRole(ORDER_NOTE_AUTHORS, `/admin/order/${orderId}`);

  try {
    await documentService.archive(documentId);
  } catch (error) {
    return mapError(error, "Gagal menghapus dokumen hasil.");
  }

  revalidateOrderRoutes(orderId);
  return idleOrderAdminState;
}
