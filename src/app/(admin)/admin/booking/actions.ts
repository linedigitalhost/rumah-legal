"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { bookingSlotFormSchema, cancelBookingSchema } from "@/lib/validation/booking";
import { serviceFieldErrors, type ServiceFormState } from "@/lib/validation/service";
import { requireRole } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import {
  BOOKING_MANAGERS,
  BookingServiceError,
  cancelBooking,
  createBookingSlot,
  toggleBookingSlotOpen,
} from "@/server/services/booking.service";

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

export async function createBookingSlotAction(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(BOOKING_MANAGERS, "/admin/booking");

  const values = {
    kind: str(formData, "kind"),
    date: str(formData, "date"),
    startTime: str(formData, "startTime"),
    endTime: str(formData, "endTime"),
    locationNote: str(formData, "locationNote"),
  };

  const parsed = bookingSlotFormSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    await createBookingSlot(parsed.data, clientIp(await headers()));
  } catch (error) {
    if (error instanceof BookingServiceError) {
      return {
        status: "error",
        message: error.message,
        errors: error.field ? { [error.field]: error.message } : undefined,
        values,
      };
    }
    console.error("[admin/booking] gagal membuat slot:", error);
    return { status: "error", message: "Gagal menambahkan slot jadwal.", values };
  }

  revalidatePath("/admin/booking");
  revalidatePath("/akun/booking");
  return {
    status: "success",
    message: "Slot jadwal baru (WITA) berhasil dibuka untuk klien.",
    savedAt: Date.now(),
  };
}

export async function toggleBookingSlotAction(
  slotId: string,
  nextOpen: boolean,
): Promise<{ ok: boolean; message?: string }> {
  await requireRole(BOOKING_MANAGERS, "/admin/booking");

  try {
    await toggleBookingSlotOpen(slotId, nextOpen, clientIp(await headers()));
  } catch (error) {
    if (error instanceof BookingServiceError) return { ok: false, message: error.message };
    return { ok: false, message: "Status slot gagal diperbarui." };
  }

  revalidatePath("/admin/booking");
  revalidatePath("/akun/booking");
  return { ok: true };
}

export async function adminCancelBookingAction(
  bookingId: string,
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  await requireRole(BOOKING_MANAGERS, "/admin/booking");

  const values = { reason: str(formData, "reason") };
  const parsed = cancelBookingSchema.safeParse(values);
  if (!parsed.success) return invalid(serviceFieldErrors(parsed.error), values);

  try {
    await cancelBooking(bookingId, parsed.data.reason, clientIp(await headers()));
  } catch (error) {
    if (error instanceof BookingServiceError) {
      return { status: "error", message: error.message, values };
    }
    console.error("[admin/booking] gagal membatalkan booking:", error);
    return { status: "error", message: "Gagal membatalkan booking.", values };
  }

  revalidatePath("/admin/booking");
  revalidatePath("/akun/booking");
  return {
    status: "success",
    message: "Booking dibatalkan. Slot terbuka kembali dan email dikirim ke klien.",
    savedAt: Date.now(),
  };
}
