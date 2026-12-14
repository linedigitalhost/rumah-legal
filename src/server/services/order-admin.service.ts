import "server-only";

import { headers } from "next/headers";

import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { clampPage } from "@/lib/pagination";
import { type AppRole, STAFF_ROLES } from "@/lib/roles";
import { parseFormSchema, toFormInputValues } from "@/lib/validation/order-form";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import { clientIp } from "@/server/rate-limit";
import { OrderError, orderScope } from "@/server/services/order.service";
import { assertId } from "@/server/services/order-core";

export const ORDER_VIEWERS: readonly AppRole[] = STAFF_ROLES;
export const ORDER_ASSIGNERS: readonly AppRole[] = ["ADMIN", "SUPER_ADMIN"];
export const ORDER_NOTE_AUTHORS: readonly AppRole[] = ["STAFF", "ADMIN", "SUPER_ADMIN"];

const PAGE_SIZE = 20;

export type AdminOrderFilter = {
  status?: OrderStatus | null;
  q?: string;
  assignee?: string;
  page?: number;
};

export async function listAdminOrders(filter: AdminOrderFilter = {}) {
  const actor = await requireRole(ORDER_VIEWERS, "/admin/order");
  const scope = orderScope(actor);

  const q = filter.q?.trim() ?? "";
  const page = clampPage(filter.page);
  const filters: Prisma.OrderWhereInput[] = [scope];

  if (filter.status) {
    filters.push({ status: filter.status });
  }
  if (filter.assignee === "unassigned") {
    filters.push({ assigneeId: null });
  } else if (filter.assignee && actor.role !== "STAFF") {
    filters.push({ assigneeId: filter.assignee });
  }
  if (q) {
    filters.push({
      OR: [
        { code: { contains: q, mode: "insensitive" } },
        { packageNameSnapshot: { contains: q, mode: "insensitive" } },
        { client: { name: { contains: q, mode: "insensitive" } } },
        { client: { email: { contains: q, mode: "insensitive" } } },
      ],
    });
  }

  const where: Prisma.OrderWhereInput = { AND: filters };

  const [total, orders, grouped, assignees] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        code: true,
        status: true,
        packageNameSnapshot: true,
        priceSnapshot: true,
        submittedAt: true,
        updatedAt: true,
        client: { select: { name: true, email: true } },
        assignee: { select: { id: true, name: true, role: true } },
        package: { select: { category: { select: { name: true } } } },
      },
    }),
    db.order.groupBy({
      by: ["status"],
      where: scope,
      _count: { _all: true },
    }),
    actor.role === "STAFF"
      ? Promise.resolve([])
      : db.user.findMany({
          where: { isActive: true, role: { in: ["STAFF", "ADMIN", "SUPER_ADMIN"] } },
          orderBy: { name: "asc" },
          select: { id: true, name: true, role: true },
        }),
  ]);

  const statusCounts = Object.fromEntries(grouped.map((g) => [g.status, g._count._all])) as Partial<
    Record<OrderStatus, number>
  >;

  return {
    actor,
    orders,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    statusCounts,
    allCount: grouped.reduce((sum, g) => sum + g._count._all, 0),
    assignees,
  };
}

export async function getAdminOrder(orderId: string) {
  const actor = await requireRole(ORDER_VIEWERS, "/admin/order");

  const order = await db.order.findFirst({
    where: { AND: [{ id: orderId }, orderScope(actor)] },
    select: {
      id: true,
      code: true,
      status: true,
      clientId: true,
      assigneeId: true,
      packageNameSnapshot: true,
      priceSnapshot: true,
      formData: true,
      submittedAt: true,
      completedAt: true,
      createdAt: true,
      updatedAt: true,
      client: { select: { id: true, name: true, email: true, phone: true } },
      assignee: { select: { id: true, name: true, role: true } },
      package: {
        select: {
          slug: true,
          estimatedDays: true,
          priceNote: true,
          formSchema: true,
          category: { select: { slug: true, name: true } },
          requirements: {
            orderBy: { sortOrder: "asc" },
            select: { id: true, label: true, isRequired: true },
          },
        },
      },
      statusHistory: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          fromStatus: true,
          toStatus: true,
          note: true,
          createdAt: true,
          changedBy: { select: { name: true, role: true } },
        },
      },
      notes: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          body: true,
          createdAt: true,
          author: { select: { name: true, role: true } },
        },
      },
      documents: {
        where: { isArchived: false },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          kind: true,
          requirementId: true,
          createdAt: true,
          file: {
            select: {
              id: true,
              originalName: true,
              mimeType: true,
              sizeBytes: true,
            },
          },
        },
      },
    },
  });

  if (!order) return null;

  const canAssign = ORDER_ASSIGNERS.includes(actor.role);
  const assignees = canAssign
    ? await db.user.findMany({
        where: { isActive: true, role: { in: ["STAFF", "ADMIN", "SUPER_ADMIN"] } },
        orderBy: { name: "asc" },
        select: { id: true, name: true, role: true },
      })
    : [];

  const fields = parseFormSchema(order.package.formSchema);
  const isAdmin = actor.role === "ADMIN" || actor.role === "SUPER_ADMIN";
  const canManageNotes =
    ORDER_NOTE_AUTHORS.includes(actor.role) &&
    (isAdmin || (actor.role === "STAFF" && order.assigneeId === actor.id));
  const canUploadResult =
    order.status === "IN_PROGRESS" &&
    (isAdmin || (actor.role === "STAFF" && order.assigneeId === actor.id));

  return {
    actor,
    order: {
      ...order,
      fields,
      inputValues: toFormInputValues(order.formData, fields),
      requirementDocs: order.documents.filter((d) => d.kind === "REQUIREMENT"),
      resultDocs: order.documents.filter((d) => d.kind === "RESULT"),
    },
    assignees,
    canAssign,
    canManageNotes,
    canUploadResult,
  };
}

export async function assignAdminOrder(orderId: string, rawAssigneeId: string | undefined) {
  const actor = await requireRole(ORDER_ASSIGNERS, `/admin/order/${orderId}`);
  assertId(orderId);
  const assigneeId = rawAssigneeId?.trim() || null;
  const ipAddress = clientIp(await headers());

  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE`;
    const order = await tx.order.findFirst({
      where: { AND: [{ id: orderId }, orderScope(actor)] },
      select: { id: true, assigneeId: true },
    });
    if (!order) throw new OrderError("NOT_FOUND", "Order tidak ditemukan.");

    if (assigneeId) {
      const target = await tx.user.findFirst({
        where: {
          id: assigneeId,
          isActive: true,
          role: { in: ["STAFF", "ADMIN", "SUPER_ADMIN"] },
        },
        select: { id: true },
      });
      if (!target) {
        throw new OrderError(
          "INVALID",
          "Penanggung jawab yang dipilih tidak aktif atau tidak berhak menangani order.",
        );
      }
    }

    if (order.assigneeId === assigneeId) {
      return { changed: false as const };
    }

    await tx.order.update({
      where: { id: order.id },
      data: { assigneeId },
    });
    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "order.assign",
        entityType: "Order",
        entityId: order.id,
        metadata: { assigneeId, previousAssigneeId: order.assigneeId },
        ipAddress,
      },
    });
    return { changed: true as const };
  });
}

export async function addInternalOrderNote(orderId: string, body: string) {
  assertId(orderId);
  const actor = await requireRole(ORDER_NOTE_AUTHORS, `/admin/order/${orderId}`);
  const ipAddress = clientIp(await headers());

  return db.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { AND: [{ id: orderId }, orderScope(actor)] },
      select: { id: true },
    });
    if (!order) throw new OrderError("NOT_FOUND", "Order tidak ditemukan.");

    const note = await tx.orderNote.create({
      data: {
        orderId: order.id,
        authorId: actor.id,
        body,
      },
      select: { id: true },
    });
    // Isi catatan internal tidak disimpan di ActivityLog.
    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "order.add_note",
        entityType: "Order",
        entityId: order.id,
        metadata: { noteId: note.id },
        ipAddress,
      },
    });
    return note;
  });
}
