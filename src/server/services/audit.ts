import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { clampPage } from "@/lib/pagination";
import type { AppRole } from "@/lib/roles";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";

export const AUDIT_VIEWERS: readonly AppRole[] = ["SUPER_ADMIN", "ADMIN", "DIRECTOR"];

const PAGE_SIZE = 30;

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

export async function listActivityLogs({
  entityType = "",
  q = "",
  page = 1,
}: {
  entityType?: string;
  q?: string;
  page?: number;
} = {}) {
  const actor = await requireRole(AUDIT_VIEWERS, "/admin/aktivitas");

  const cleanEntity = entityType.trim();
  const cleanQ = q.trim();
  const safePage = clampPage(page);
  const filters: Prisma.ActivityLogWhereInput[] = [];

  if (cleanEntity) {
    filters.push({ entityType: cleanEntity });
  }
  if (cleanQ) {
    filters.push({
      OR: [
        { action: { contains: cleanQ, mode: "insensitive" } },
        { entityId: { contains: cleanQ, mode: "insensitive" } },
        { actor: { name: { contains: cleanQ, mode: "insensitive" } } },
      ],
    });
  }

  const where: Prisma.ActivityLogWhereInput = filters.length > 0 ? { AND: filters } : {};

  const [total, logs, entityGroups] = await Promise.all([
    db.activityLog.count({ where }),
    db.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (safePage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        metadata: true,
        ipAddress: true,
        createdAt: true,
        actor: { select: { name: true, role: true } },
      },
    }),
    db.activityLog.groupBy({
      by: ["entityType"],
      _count: { _all: true },
      orderBy: { entityType: "asc" },
    }),
  ]);

  return {
    actor,
    logs,
    total,
    page: safePage,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    entityTypes: entityGroups.map((g) => ({ entityType: g.entityType, count: g._count._all })),
  };
}
