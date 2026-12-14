import "server-only";

import type { PublicOrderStatusResult } from "@/lib/validation/order-status-lookup";
import { db } from "@/server/db";

/**
 * Mengambil status publik order dari kode tanpa data pribadi klien (UU PDP).
 * Order yang belum pernah diajukan (termasuk draf yang dibatalkan) dianggap tidak ada.
 */
export async function lookupPublicOrderStatus(
  code: string,
): Promise<PublicOrderStatusResult | null> {
  const normalized = code.trim().toUpperCase();
  const order = await db.order.findFirst({
    where: { code: normalized, submittedAt: { not: null } },
    select: {
      code: true,
      packageNameSnapshot: true,
      status: true,
      submittedAt: true,
      updatedAt: true,
      statusHistory: {
        where: { toStatus: { not: "DRAFT" } },
        orderBy: { createdAt: "asc" },
        select: { toStatus: true, createdAt: true },
      },
    },
  });

  if (!order) return null;

  return {
    code: order.code,
    packageName: order.packageNameSnapshot,
    status: order.status,
    submittedAt: order.submittedAt ? order.submittedAt.toISOString() : null,
    updatedAt: order.updatedAt.toISOString(),
    milestones: order.statusHistory.map((h) => ({
      status: h.toStatus,
      at: h.createdAt.toISOString(),
    })),
  };
}
