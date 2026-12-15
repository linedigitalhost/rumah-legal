"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { type ServiceFormState } from "@/lib/validation/service";
import { clientIp } from "@/server/rate-limit";
import { InvoiceServiceError, submitManualPaymentProof } from "@/server/services/invoice.service";
import { initiateMidtransSnapPayment } from "@/server/services/midtrans.service";
import { requireOrderActor } from "@/server/services/order.service";

export async function uploadPaymentProofAction(
  invoiceId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireOrderActor();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return {
      status: "error",
      message: "Pilih berkas bukti transfer terlebih dahulu (PDF, JPG, PNG, atau DOCX).",
      errors: { file: "Berkas bukti transfer wajib dipilih." },
    };
  }

  try {
    const ip = clientIp(await headers());
    const saved = await submitManualPaymentProof(invoiceId, {
      fileName: file.name,
      data: new Uint8Array(await file.arrayBuffer()),
      ipAddress: ip,
    });
    revalidatePath(`/akun/order/${saved.orderCode}`);
    revalidatePath("/akun/order");
    revalidatePath(`/admin/order/${saved.orderId}`);
    revalidatePath("/admin/pembayaran");
    return {
      status: "success",
      message: `Bukti transfer untuk ${saved.number} berhasil diunggah dan menunggu verifikasi admin.`,
      savedAt: Date.now(),
    };
  } catch (error) {
    if (error instanceof InvoiceServiceError) {
      return {
        status: "error",
        message: error.message,
        errors: error.field ? { [error.field]: error.message } : undefined,
      };
    }
    console.error("[akun/order/invoice] unggah bukti gagal:", error);
    return {
      status: "error",
      message: "Terjadi gangguan saat mengunggah bukti transfer. Silakan coba lagi.",
    };
  }
}

export async function initiateOnlinePaymentAction(
  invoiceId: string,
): Promise<{ ok: boolean; token?: string; redirectUrl?: string; message?: string }> {
  await requireOrderActor();

  try {
    const ip = clientIp(await headers());
    const result = await initiateMidtransSnapPayment(invoiceId, ip);
    revalidatePath(`/akun/order/${result.orderCode}`);
    return { ok: true, token: result.token, redirectUrl: result.redirectUrl };
  } catch (error) {
    if (error instanceof InvoiceServiceError) {
      return { ok: false, message: error.message };
    }
    console.error("[akun/order/invoice] inisiasi Midtrans gagal:", error);
    return {
      ok: false,
      message: "Terjadi gangguan saat menyiapkan pembayaran online.",
    };
  }
}
