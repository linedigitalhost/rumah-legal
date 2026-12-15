import { z } from "@/lib/zod";

import { NOTE_MAX, ORDER_STATUSES } from "@/lib/order-status";

const id = z.string().min(1).max(40);

export const createOrderSchema = z.object({ packageId: id });

export const transitionSchema = z.object({
  orderId: id,
  to: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(NOTE_MAX, `Catatan maksimal ${NOTE_MAX} karakter.`).optional(),
});

export const INTERNAL_NOTE_MAX = 2000;

export const orderAssignSchema = z.object({
  assigneeId: z.string().trim().max(40).optional(),
});

export const orderInternalNoteSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Catatan internal wajib diisi.")
    .max(INTERNAL_NOTE_MAX, `Catatan internal maksimal ${INTERNAL_NOTE_MAX} karakter.`),
});

export type OrderAdminActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Record<string, string>;
};

export const idleOrderAdminState: OrderAdminActionState = { status: "idle" };
