import "server-only";

import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import {
  buildOrderFormSchema,
  parseFormSchema,
  toFormInputValues,
} from "@/lib/validation/order-form";
import { db } from "@/server/db";
import { assertId } from "@/server/services/order-core";
import {
  OrderError,
  orderScope,
  orderService,
  requireOrderActor,
} from "@/server/services/order.service";

export type ClientOrderFilter = "all" | "revision" | "draft" | "active" | "completed" | "closed";

const FILTER_STATUSES: Record<Exclude<ClientOrderFilter, "all">, OrderStatus[]> = {
  revision: ["NEEDS_REVISION"],
  draft: ["DRAFT"],
  active: ["SUBMITTED", "VERIFYING", "IN_PROGRESS"],
  completed: ["COMPLETED"],
  closed: ["REJECTED", "CANCELLED"],
};

async function ensureClientActor() {
  const actor = await requireOrderActor();
  if (actor.role !== "CLIENT") {
    throw new OrderError("FORBIDDEN", "Halaman ini hanya tersedia untuk akun klien.");
  }
  return actor;
}

export async function getClientDashboardSummary() {
  const actor = await requireOrderActor();
  if (actor.role !== "CLIENT") {
    return { isClient: false as const };
  }

  const [grouped, recent] = await Promise.all([
    db.order.groupBy({
      by: ["status"],
      where: orderScope(actor),
      _count: { _all: true },
    }),
    db.order.findMany({
      where: orderScope(actor),
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        code: true,
        status: true,
        packageNameSnapshot: true,
        priceSnapshot: true,
        updatedAt: true,
        package: { select: { category: { select: { name: true } } } },
      },
    }),
  ]);

  const counts = Object.fromEntries(grouped.map((g) => [g.status, g._count._all])) as Partial<
    Record<OrderStatus, number>
  >;

  return {
    isClient: true as const,
    counts: {
      draft: counts.DRAFT ?? 0,
      revision: counts.NEEDS_REVISION ?? 0,
      active: (counts.SUBMITTED ?? 0) + (counts.VERIFYING ?? 0) + (counts.IN_PROGRESS ?? 0),
      completed: counts.COMPLETED ?? 0,
    },
    recent,
  };
}

export async function listClientOrders({
  filter = "all",
  q = "",
}: {
  filter?: ClientOrderFilter;
  q?: string;
}) {
  const actor = await requireOrderActor();
  if (actor.role !== "CLIENT") {
    return {
      isClient: false as const,
      orders: [],
      counts: {} as Record<ClientOrderFilter, number>,
    };
  }

  const scope = orderScope(actor);
  const trimmedQ = q.trim();
  const searchWhere: Prisma.OrderWhereInput = trimmedQ
    ? {
        OR: [
          { code: { contains: trimmedQ, mode: "insensitive" } },
          { packageNameSnapshot: { contains: trimmedQ, mode: "insensitive" } },
        ],
      }
    : {};
  const statusWhere: Prisma.OrderWhereInput =
    filter !== "all" ? { status: { in: FILTER_STATUSES[filter] } } : {};

  const [orders, grouped] = await Promise.all([
    db.order.findMany({
      where: { AND: [scope, statusWhere, searchWhere] },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        code: true,
        status: true,
        packageNameSnapshot: true,
        priceSnapshot: true,
        submittedAt: true,
        completedAt: true,
        updatedAt: true,
        package: { select: { category: { select: { name: true } } } },
      },
    }),
    db.order.groupBy({
      by: ["status"],
      where: scope,
      _count: { _all: true },
    }),
  ]);

  const byStatus = Object.fromEntries(grouped.map((g) => [g.status, g._count._all])) as Partial<
    Record<OrderStatus, number>
  >;
  const countOf = (statuses: OrderStatus[]) =>
    statuses.reduce((sum, s) => sum + (byStatus[s] ?? 0), 0);

  const counts: Record<ClientOrderFilter, number> = {
    all: grouped.reduce((sum, g) => sum + g._count._all, 0),
    revision: countOf(FILTER_STATUSES.revision),
    draft: countOf(FILTER_STATUSES.draft),
    active: countOf(FILTER_STATUSES.active),
    completed: countOf(FILTER_STATUSES.completed),
    closed: countOf(FILTER_STATUSES.closed),
  };

  return { isClient: true as const, orders, counts };
}

export async function getClientOrderDetail(code: string) {
  const actor = await requireOrderActor();
  if (actor.role !== "CLIENT") return null;

  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const order = await db.order.findFirst({
    where: { AND: [{ code: normalized }, orderScope(actor)] },
    select: {
      id: true,
      code: true,
      status: true,
      packageNameSnapshot: true,
      priceSnapshot: true,
      formData: true,
      submittedAt: true,
      completedAt: true,
      createdAt: true,
      updatedAt: true,
      package: {
        select: {
          slug: true,
          priceNote: true,
          estimatedDays: true,
          formSchema: true,
          category: { select: { slug: true, name: true } },
          requirements: {
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              label: true,
              description: true,
              isRequired: true,
              acceptedMime: true,
              maxFiles: true,
            },
          },
        },
      },
      // Hanya statusHistory publik (OrderNote tidak pernah diambil/tampil ke klien).
      statusHistory: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          fromStatus: true,
          toStatus: true,
          note: true,
          createdAt: true,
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

  const fields = parseFormSchema(order.package.formSchema);
  const requirementDocs = order.documents.filter((d) => d.kind === "REQUIREMENT");
  // Dokumen hasil baru boleh dilihat/diunduh klien setelah order COMPLETED.
  const resultDocs =
    order.status === "COMPLETED" ? order.documents.filter((d) => d.kind === "RESULT") : [];

  return {
    id: order.id,
    code: order.code,
    status: order.status,
    packageNameSnapshot: order.packageNameSnapshot,
    priceSnapshot: order.priceSnapshot,
    submittedAt: order.submittedAt,
    completedAt: order.completedAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    fields,
    inputValues: toFormInputValues(order.formData, fields),
    pkg: {
      slug: order.package.slug,
      priceNote: order.package.priceNote,
      estimatedDays: order.package.estimatedDays,
      category: order.package.category,
      requirements: order.package.requirements,
    },
    statusHistory: order.statusHistory,
    requirementDocs,
    resultDocs,
  };
}

export async function resubmitClientOrder(orderId: string) {
  assertId(orderId);
  const actor = await ensureClientActor();
  const order = await db.order.findFirst({
    where: { AND: [{ id: orderId }, orderScope(actor)] },
    select: {
      id: true,
      status: true,
      formData: true,
      package: { select: { formSchema: true } },
    },
  });
  if (!order) throw new OrderError("NOT_FOUND", "Order tidak ditemukan.");
  if (order.status !== "NEEDS_REVISION") {
    throw new OrderError("CONFLICT", "Perbaikan hanya dapat dikirim saat status Perlu Perbaikan.");
  }

  const fields = parseFormSchema(order.package.formSchema);
  if (fields.length > 0) {
    const parsed = buildOrderFormSchema(fields).safeParse(
      toFormInputValues(order.formData, fields),
    );
    if (!parsed.success) {
      throw new OrderError(
        "INCOMPLETE",
        "Data formulir wajib belum lengkap. Simpan perubahan formulir sebelum mengirim ulang.",
      );
    }
  }

  return orderService.transition({ orderId, to: "VERIFYING" });
}

export async function cancelClientOrder(orderId: string) {
  assertId(orderId);
  await ensureClientActor();
  return orderService.transition({ orderId, to: "CANCELLED" });
}
