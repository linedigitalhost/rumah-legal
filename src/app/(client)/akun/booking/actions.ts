"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { cancelBookingSchema, createBookingSchema } from "@/lib/validation/booking";
import { serviceFieldErrors, type ServiceFormState } from "@/lib/validation/service";
import { clientIp } from "@/server/rate-limit";
import {
  bookConsultationSlot,
  BookingServiceError,
  cancelBooking,
} from "@/server/services/booking.service";
import { requireOrderActor } from "@/server/services/order.service";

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

export async function createClientBookingAction(
  slotId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireOrderActor();

  const values = {
    topic: str(formData, "topic"),
    notes: str(formData, "notes"),
  };

  const parsed = createBookingSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    await bookConsultationSlot(slotId, parsed.data, clientIp(await headers()));
  } catch (error) {
    if (error instanceof BookingServiceError) {
      return {
        status: "error",
        message: error.message,
        errors: error.field ? { [error.field]: error.message } : undefined,
        values,
      };
    }
    console.error("[akun/booking] gagal memesan slot:", error);
    return {
      status: "error",
      message: "Terjadi gangguan saat memesan jadwal. Silakan coba lagi.",
      values,
    };
  }

  revalidatePath("/akun/booking");
  revalidatePath("/admin/booking");
  return {
    status: "success",
    message: "Jadwal konsultasi berhasil dipesan. Konfirmasi telah dikirim ke email Anda.",
    savedAt: Date.now(),
  };
}

export async function cancelClientBookingAction(
  bookingId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireOrderActor();

  const values = { reason: str(formData, "reason") };
  const parsed = cancelBookingSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    await cancelBooking(bookingId, parsed.data.reason, clientIp(await headers()));
  } catch (error) {
    if (error instanceof BookingServiceError) {
      return { status: "error", message: error.message, values };
    }
    console.error("[akun/booking] gagal membatalkan booking:", error);
    return {
      status: "error",
      message: "Terjadi gangguan saat membatalkan jadwal.",
      values,
    };
  }

  revalidatePath("/akun/booking");
  revalidatePath("/admin/booking");
  return {
    status: "success",
    message: "Pemesanan jadwal dibatalkan. Slot kembali tersedia.",
    savedAt: Date.now(),
  };
}
