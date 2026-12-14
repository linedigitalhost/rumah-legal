"use server";

import { revalidatePath } from "next/cache";

import { idleOrderFormState, type OrderFormActionState } from "@/lib/validation/order-form";
import { cancelClientOrder, resubmitClientOrder } from "@/server/services/client-order.service";
import { OrderError, requireOrderActor } from "@/server/services/order.service";

export async function resubmitOrderAction(
  orderId: string,
  _prev: OrderFormActionState,
): Promise<OrderFormActionState> {
  void _prev;
  await requireOrderActor();

  try {
    await resubmitClientOrder(orderId);
  } catch (error) {
    if (error instanceof OrderError) {
      return { status: "error", message: error.message };
    }
    console.error(
      "[client-order] kirim perbaikan gagal:",
      error instanceof Error ? error.message : error,
    );
    return { status: "error", message: "Gagal mengirim perbaikan order. Silakan coba lagi." };
  }

  revalidatePath("/akun");
  revalidatePath("/akun/order", "layout");
  return {
    status: "success",
    message: "Perbaikan berhasil dikirim. Tim kami akan memeriksa kembali berkas Anda.",
  };
}

export async function cancelClientOrderAction(
  orderId: string,
  _prev: OrderFormActionState,
): Promise<OrderFormActionState> {
  void _prev;
  await requireOrderActor();

  try {
    await cancelClientOrder(orderId);
  } catch (error) {
    if (error instanceof OrderError) {
      return { status: "error", message: error.message };
    }
    console.error(
      "[client-order] batal order gagal:",
      error instanceof Error ? error.message : error,
    );
    return { status: "error", message: "Gagal membatalkan order. Silakan coba lagi." };
  }

  revalidatePath("/akun");
  revalidatePath("/akun/order", "layout");
  return idleOrderFormState;
}
