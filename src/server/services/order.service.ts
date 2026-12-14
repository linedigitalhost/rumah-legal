import "server-only";

import { headers } from "next/headers";

import { isStaffRole } from "@/lib/roles";
import { requireRole, requireUser } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import { createDraft, type TransitionInput, transitionOrder } from "@/server/services/order-core";
import { notifyOrderStatusChange } from "@/server/services/order-notify";

export { OrderError, orderScope } from "@/server/services/order-core";

/** Pelaku order dari sesi. Staf wajib sudah mengaktifkan 2FA. */
export async function requireOrderActor() {
  const user = await requireUser("/akun");
  return isStaffRole(user.role) ? requireRole() : user;
}

// Panggil dari server action setelah input lolos zod (lib/validation/order.ts).
// Notifikasi email perubahan status (task 3.6) dipasang di sini, setelah transaksi selesai.
export const orderService = {
  async createDraft(packageId: string) {
    const actor = await requireOrderActor();
    return createDraft(actor, packageId, clientIp(await headers()));
  },

  async transition(input: TransitionInput) {
    const actor = await requireOrderActor();
    const result = await transitionOrder(actor, input, clientIp(await headers()));
    await notifyOrderStatusChange({
      orderId: result.id,
      code: result.code,
      from: result.from,
      to: result.to,
      note: input.note,
    });
    return result;
  },
};
