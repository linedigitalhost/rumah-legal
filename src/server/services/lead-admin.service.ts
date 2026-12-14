import "server-only";

import type { LeadStatus, Prisma } from "@/generated/prisma/client";
import { type AppRole, STAFF_ROLES } from "@/lib/roles";
import type { LeadUpdateInput, ManualLeadInput } from "@/lib/validation/lead";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";

// Pengelolaan lead untuk area admin.
// STAFF, ADMIN, SUPER_ADMIN dapat melihat dan mengelola; DIRECTOR hanya boleh melihat (ARCHITECTURE.md §4).
// Setiap fungsi memanggil requireRole() sendiri di server dan mencatat perubahan ke ActivityLog tanpa PII.

export const LEAD_VIEWERS: readonly AppRole[] = STAFF_ROLES;
export const LEAD_MANAGERS: readonly AppRole[] = ["STAFF", "ADMIN", "SUPER_ADMIN"];

const PAGE_SIZE = 20;

export type LeadErrorCode = "FORBIDDEN" | "NOT_FOUND";

export class LeadServiceError extends Error {
  readonly code: LeadErrorCode;
  readonly field?: string;

  constructor(code: LeadErrorCode, message: string, field?: string) {
    super(message);
    this.code = code;
    this.field = field;
  }
}

async function requireLeadViewer() {
  const actor = await requireRole(LEAD_VIEWERS, "/admin/lead");
  if (!LEAD_VIEWERS.includes(actor.role)) {
    throw new LeadServiceError("FORBIDDEN", "Anda tidak memiliki hak akses untuk melihat lead.");
  }
  return actor;
}

async function requireLeadManager() {
  const actor = await requireRole(LEAD_MANAGERS, "/admin/lead");
  if (!LEAD_MANAGERS.includes(actor.role)) {
    throw new LeadServiceError("FORBIDDEN", "Peran Anda hanya memiliki akses lihat untuk lead.");
  }
  return actor;
}

async function resolveServiceNames(slugs: string[]) {
  const unique = [...new Set(slugs.filter(Boolean))];
  if (unique.length === 0) return new Map<string, string>();
  const where = { slug: { in: unique } };
  const select = { slug: true, name: true };
  const [categories, packages] = await Promise.all([
    db.serviceCategory.findMany({ where, select }),
    db.servicePackage.findMany({ where, select }),
  ]);
  return new Map([...categories, ...packages].map((item) => [item.slug, item.name]));
}

async function listActiveAssignees() {
  return db.user.findMany({
    where: { isActive: true, role: { in: ["STAFF", "ADMIN", "SUPER_ADMIN"] } },
    orderBy: [{ name: "asc" }],
    select: { id: true, name: true, role: true },
  });
}

async function assertValidAssignee(assigneeId: string | null) {
  if (!assigneeId) return;
  const user = await db.user.findFirst({
    where: {
      id: assigneeId,
      isActive: true,
      role: { in: ["STAFF", "ADMIN", "SUPER_ADMIN"] },
    },
    select: { id: true },
  });
  if (!user) {
    throw new LeadServiceError(
      "NOT_FOUND",
      "Penanggung jawab yang dipilih tidak valid atau sudah dinonaktifkan.",
      "assigneeId",
    );
  }
}

export type AdminLeadFilter = {
  status?: LeadStatus | null;
  q?: string;
  assignee?: string;
  page?: number;
};

export async function listAdminLeads(filter: AdminLeadFilter = {}) {
  const actor = await requireLeadViewer();

  const q = filter.q?.trim() ?? "";
  const page = Math.max(1, filter.page ?? 1);
  const where: Prisma.LeadWhereInput = {};

  if (filter.status) {
    where.status = filter.status;
  }

  if (filter.assignee === "me") {
    where.assigneeId = actor.id;
  } else if (filter.assignee === "unassigned") {
    where.assigneeId = null;
  } else if (filter.assignee) {
    where.assigneeId = filter.assignee;
  }

  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
      { email: { contains: q, mode: "insensitive" } },
      { message: { contains: q, mode: "insensitive" } },
    ];
  }

  const [leads, totalFiltered, groupedCounts, assignees] = await Promise.all([
    db.lead.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        serviceInterest: true,
        source: true,
        status: true,
        assigneeId: true,
        assignee: { select: { id: true, name: true } },
        createdAt: true,
      },
    }),
    db.lead.count({ where }),
    db.lead.groupBy({ by: ["status"], _count: { _all: true } }),
    listActiveAssignees(),
  ]);

  const serviceNames = await resolveServiceNames(
    leads.flatMap((lead) => (lead.serviceInterest ? [lead.serviceInterest] : [])),
  );

  const statusCounts: Record<LeadStatus, number> = {
    NEW: 0,
    CONTACTED: 0,
    QUALIFIED: 0,
    CONVERTED: 0,
    LOST: 0,
  };
  let totalAll = 0;
  for (const row of groupedCounts) {
    statusCounts[row.status] = row._count._all;
    totalAll += row._count._all;
  }

  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));

  return {
    actorRole: actor.role,
    canManage: LEAD_MANAGERS.includes(actor.role),
    leads: leads.map((lead) => ({
      ...lead,
      serviceInterestLabel: lead.serviceInterest
        ? (serviceNames.get(lead.serviceInterest) ?? lead.serviceInterest)
        : null,
    })),
    totalFiltered,
    totalAll,
    statusCounts,
    assignees,
    page: Math.min(page, totalPages),
    totalPages,
    pageSize: PAGE_SIZE,
  };
}

export async function getAdminLead(id: string) {
  const actor = await requireLeadViewer();

  const lead = await db.lead.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      serviceInterest: true,
      message: true,
      source: true,
      status: true,
      assigneeId: true,
      assignee: { select: { id: true, name: true, role: true } },
      consentAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!lead) return null;

  const [serviceNames, assignees, history] = await Promise.all([
    lead.serviceInterest ? resolveServiceNames([lead.serviceInterest]) : Promise.resolve(new Map()),
    listActiveAssignees(),
    db.activityLog.findMany({
      where: { entityType: "Lead", entityId: id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        action: true,
        metadata: true,
        createdAt: true,
        actor: { select: { name: true, role: true } },
      },
    }),
  ]);

  return {
    canManage: LEAD_MANAGERS.includes(actor.role),
    lead: {
      ...lead,
      serviceInterestLabel: lead.serviceInterest
        ? (serviceNames.get(lead.serviceInterest) ?? lead.serviceInterest)
        : null,
    },
    assignees,
    history,
  };
}

export async function listLeadFormOptions() {
  await requireLeadManager();

  const [assignees, categories] = await Promise.all([
    listActiveAssignees(),
    db.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: {
        name: true,
        packages: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { slug: true, name: true },
        },
      },
    }),
  ]);

  return { assignees, categories };
}

export async function updateLead(id: string, input: LeadUpdateInput, ipAddress?: string | null) {
  const actor = await requireLeadManager();
  await assertValidAssignee(input.assigneeId);

  return db.$transaction(async (tx) => {
    const existing = await tx.lead.findUnique({
      where: { id },
      select: { id: true, status: true, assigneeId: true },
    });
    if (!existing) {
      throw new LeadServiceError("NOT_FOUND", "Lead tidak ditemukan.");
    }

    const statusChanged = existing.status !== input.status;
    const assigneeChanged = existing.assigneeId !== input.assigneeId;

    if (!statusChanged && !assigneeChanged) {
      return { id, changed: false };
    }

    await tx.lead.update({
      where: { id },
      data: {
        status: input.status,
        assigneeId: input.assigneeId,
      },
      select: { id: true },
    });

    const action =
      statusChanged && assigneeChanged
        ? "lead.update"
        : statusChanged
          ? "lead.update_status"
          : "lead.assign";

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action,
        entityType: "Lead",
        entityId: id,
        ipAddress: ipAddress ?? null,
        // Hanya catat status & ID PIC, jangan simpan PII (nama/telepon/email/pesan).
        metadata: {
          previousStatus: existing.status,
          status: input.status,
          previousAssigneeId: existing.assigneeId,
          assigneeId: input.assigneeId,
        },
      },
    });

    return { id, changed: true };
  });
}

export async function createManualLead(input: ManualLeadInput, ipAddress?: string | null) {
  const actor = await requireLeadManager();
  await assertValidAssignee(input.assigneeId);

  let serviceInterest: string | null = null;
  if (input.serviceInterest) {
    const [pkg, cat] = await Promise.all([
      db.servicePackage.findFirst({
        where: { slug: input.serviceInterest, isActive: true },
        select: { slug: true },
      }),
      db.serviceCategory.findFirst({
        where: { slug: input.serviceInterest, isActive: true },
        select: { slug: true },
      }),
    ]);
    serviceInterest = pkg?.slug ?? cat?.slug ?? null;
  }

  return db.$transaction(async (tx) => {
    const created = await tx.lead.create({
      data: {
        name: input.name,
        phone: input.phone,
        email: input.email,
        serviceInterest,
        message: input.message,
        source: input.source,
        status: input.status,
        assigneeId: input.assigneeId,
        consentAt: new Date(),
      },
      select: { id: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "lead.create_manual",
        entityType: "Lead",
        entityId: created.id,
        ipAddress: ipAddress ?? null,
        metadata: {
          source: input.source,
          status: input.status,
          serviceInterest,
          assigneeId: input.assigneeId,
        },
      },
    });

    return created;
  });
}
