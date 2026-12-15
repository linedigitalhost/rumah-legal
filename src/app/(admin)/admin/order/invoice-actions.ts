"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { invoiceFormSchema } from "@/lib/validation/invoice";
import { paymentRejectionSchema } from "@/lib/validation/payment";
import { serviceFieldErrors, type ServiceFormState } from "@/lib/validation/service";
import { requireRole } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import { reconcileDuitkuPayment } from "@/server/services/duitku.service";
import {
  createOrderInvoice,
  INVOICE_MANAGERS,
  InvoiceServiceError,
  markInvoicePaidManual,
  rejectInvoicePaymentProof,
  transitionInvoiceStatus,
  updateDraftInvoice,
} from "@/server/services/invoice.service";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "");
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

function handleInvoiceError(error: unknown, values?: Record<string, string>): ServiceFormState {
  if (error instanceof InvoiceServiceError) {
    return {
      status: "error",
      message: error.message,
      errors: error.field ? { [error.field]: error.message } : undefined,
      values,
    };
  }
  console.error("[admin/order/invoice] operasi gagal:", error);
  return {
    status: "error",
    message: "Terjadi gangguan di sisi kami. Perubahan belum disimpan, silakan coba lagi.",
    values,
  };
}

export async function createInvoiceAction(
  orderId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(INVOICE_MANAGERS, `/admin/order/${orderId}`);

  const values = {
    amount: str(formData, "amount"),
    description: str(formData, "description"),
    dueDate: str(formData, "dueDate"),
  };
  const issueNow = str(formData, "intent") === "issue";

  const parsed = invoiceFormSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    const ip = clientIp(await headers());
    const created = await createOrderInvoice(orderId, parsed.data, {
      issueNow,
      ipAddress: ip,
    });
    revalidatePath(`/admin/order/${orderId}`);
    revalidatePath("/admin/pembayaran");
    revalidatePath("/akun/order");
    return {
      status: "success",
      message: issueNow
        ? `Invoice ${created.number} diterbitkan kepada klien.`
        : `Draf invoice ${created.number} tersimpan.`,
      savedAt: Date.now(),
    };
  } catch (error) {
    return handleInvoiceError(error, values);
  }
}

export async function updateDraftInvoiceAction(
  invoiceId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(INVOICE_MANAGERS, "/admin/order");

  const values = {
    amount: str(formData, "amount"),
    description: str(formData, "description"),
    dueDate: str(formData, "dueDate"),
  };
  const issueNow = str(formData, "intent") === "issue";

  const parsed = invoiceFormSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    const ip = clientIp(await headers());
    const updated = await updateDraftInvoice(invoiceId, parsed.data, {
      issueNow,
      ipAddress: ip,
    });
    revalidatePath(`/admin/order/${updated.orderId}`);
    revalidatePath("/admin/pembayaran");
    revalidatePath("/akun/order");
    return {
      status: "success",
      message: issueNow
        ? `Invoice ${updated.number} diterbitkan kepada klien.`
        : `Draf invoice ${updated.number} diperbarui.`,
      savedAt: Date.now(),
    };
  } catch (error) {
    return handleInvoiceError(error, values);
  }
}

export async function transitionInvoiceAction(
  invoiceId: string,
  to: "ISSUED" | "VOID",
): Promise<{ ok: boolean; message?: string }> {
  await requireRole(INVOICE_MANAGERS, "/admin/order");

  try {
    const ip = clientIp(await headers());
    const updated = await transitionInvoiceStatus(invoiceId, to, ip);
    revalidatePath(`/admin/order/${updated.orderId}`);
    revalidatePath("/admin/pembayaran");
    revalidatePath("/akun/order");
    return { ok: true };
  } catch (error) {
    if (error instanceof InvoiceServiceError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: "Status invoice gagal diperbarui." };
  }
}

export async function markInvoicePaidAction(
  invoiceId: string,
): Promise<{ ok: boolean; message?: string }> {
  await requireRole(INVOICE_MANAGERS, "/admin/order");

  try {
    const ip = clientIp(await headers());
    const updated = await markInvoicePaidManual(invoiceId, ip);
    revalidatePath(`/admin/order/${updated.orderId}`);
    revalidatePath("/admin/pembayaran");
    revalidatePath(`/akun/order/${updated.order.code}`);
    revalidatePath("/akun/order");
    return { ok: true };
  } catch (error) {
    if (error instanceof InvoiceServiceError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: "Gagal menandai invoice lunas." };
  }
}

export async function rejectInvoiceProofAction(
  invoiceId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(INVOICE_MANAGERS, "/admin/order");

  const values = { reason: str(formData, "reason") };
  const parsed = paymentRejectionSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    const ip = clientIp(await headers());
    const updated = await rejectInvoicePaymentProof(invoiceId, parsed.data.reason, ip);
    revalidatePath(`/admin/order/${updated.orderId}`);
    revalidatePath("/admin/pembayaran");
    revalidatePath(`/akun/order/${updated.order.code}`);
    revalidatePath("/akun/order");
    return {
      status: "success",
      message: `Bukti transfer ${updated.number} ditolak dan email pemberitahuan dikirim ke klien.`,
      savedAt: Date.now(),
    };
  } catch (error) {
    return handleInvoiceError(error, values);
  }
}

export async function reconcileDuitkuPaymentAction(invoiceId: string): Promise<ServiceFormState> {
  await requireRole(INVOICE_MANAGERS, "/admin/order");
  try {
    const result = await reconcileDuitkuPayment(invoiceId, clientIp(await headers()));
    revalidatePath(`/admin/order/${result.orderId}`);
    revalidatePath("/admin/pembayaran");
    revalidatePath(`/akun/order/${result.orderCode}`);
    revalidatePath("/akun/order");
    return { status: "success", message: result.message };
  } catch (error) {
    return handleInvoiceError(error);
  }
}
