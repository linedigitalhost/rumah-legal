// Label Bahasa Indonesia untuk nilai enum (ADR 0005).
import type { OrderStatus } from "@/generated/prisma/client";

export const orderStatusLabels: Record<OrderStatus, string> = {
  DRAFT: "Draf",
  SUBMITTED: "Diajukan",
  VERIFYING: "Verifikasi",
  NEEDS_REVISION: "Perlu Perbaikan",
  IN_PROGRESS: "Diproses",
  COMPLETED: "Selesai",
  REJECTED: "Ditolak",
  CANCELLED: "Dibatalkan",
};
