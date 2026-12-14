import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";

export type AuditInput = {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
};

/**
 * Mencatat kejadian keamanan/aktivitas ke ActivityLog tanpa menggagalkan alur utama bila
 * penulisan log bermasalah. Jangan pernah mengirim sandi, token, atau NIK ke `metadata`.
 */
export async function recordActivity(input: AuditInput): Promise<void> {
  try {
    await db.activityLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        metadata: input.metadata,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (error) {
    console.error(`[audit] gagal mencatat "${input.action}":`, error);
  }
}
