import { z } from "zod";

import { NOTE_MAX, ORDER_STATUSES } from "@/lib/order-status";

const id = z.string().min(1).max(40);

export const createOrderSchema = z.object({ packageId: id });

export const transitionSchema = z.object({
  orderId: id,
  to: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(NOTE_MAX, `Catatan maksimal ${NOTE_MAX} karakter.`).optional(),
});
