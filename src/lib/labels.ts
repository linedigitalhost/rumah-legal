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

export const orderStatusBadgeClasses: Record<OrderStatus, string> = {
  DRAFT: "bg-sand text-charcoal",
  SUBMITTED: "bg-navy-100 text-navy-800",
  VERIFYING: "bg-navy-50 text-navy-700",
  NEEDS_REVISION: "bg-warning-soft text-warning-text",
  IN_PROGRESS: "bg-gold-100 text-gold-800",
  COMPLETED: "bg-success-soft text-success-text",
  REJECTED: "bg-danger-soft text-danger",
  CANCELLED: "bg-sand text-slate",
};
