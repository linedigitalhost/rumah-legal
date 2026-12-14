import "server-only";

import { headers } from "next/headers";

import {
  buildOrderFormSchema,
  type FormFieldDef,
  orderFormFieldErrors,
  parseFormSchema,
  toFormInputValues,
} from "@/lib/validation/order-form";
import { createOrderSchema } from "@/lib/validation/order";
import { db } from "@/server/db";
import { clientIp, rateLimit } from "@/server/rate-limit";
import {
  OrderError,
  orderScope,
  orderService,
  requireOrderActor,
} from "@/server/services/order.service";

export const MAX_DRAFTS_PER_CLIENT = 10;

async function ensureClientActor() {
  const actor = await requireOrderActor();
  if (actor.role !== "CLIENT") {
    throw new OrderError("FORBIDDEN", "Order hanya dapat dibuat dari akun klien.");
  }
  return actor;
}

export async function listClientOrderStartData() {
  const actor = await requireOrderActor();
  if (actor.role !== "CLIENT") {
    return {
      isClient: false as const,
      drafts: [],
      categories: [],
    };
  }

  const [drafts, categories] = await Promise.all([
    db.order.findMany({
      where: { AND: [orderScope(actor), { status: "DRAFT" }] },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        code: true,
        packageNameSnapshot: true,
        priceSnapshot: true,
        updatedAt: true,
        package: { select: { slug: true, category: { select: { name: true } } } },
      },
    }),
    db.serviceCategory.findMany({
      where: { isActive: true, packages: { some: { isActive: true } } },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        slug: true,
        name: true,
        summary: true,
        packages: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            slug: true,
            name: true,
            summary: true,
            priceFrom: true,
            priceNote: true,
            estimatedDays: true,
            _count: { select: { requirements: { where: { isRequired: true } } } },
          },
        },
      },
    }),
  ]);

  return { isClient: true as const, drafts, categories };
}

export async function getPackageForOrderStart(packageSlug: string) {
  await requireOrderActor();
  const pkg = await db.servicePackage.findFirst({
    where: { slug: packageSlug, isActive: true, category: { isActive: true } },
    select: {
      id: true,
      slug: true,
      name: true,
      summary: true,
      priceFrom: true,
      priceNote: true,
      estimatedDays: true,
      formSchema: true,
      category: { select: { slug: true, name: true } },
      requirements: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, label: true, description: true, isRequired: true },
      },
    },
  });
  if (!pkg) return null;
  return {
    ...pkg,
    fields: parseFormSchema(pkg.formSchema),
  };
}

export async function createClientDraft(packageId: string) {
  const parsed = createOrderSchema.safeParse({ packageId });
  if (!parsed.success) {
    throw new OrderError("INVALID", "Paket layanan tidak valid.");
  }
  const actor = await ensureClientActor();

  if (!rateLimit(`draft-create:${actor.id}`, 10, 15 * 60_000)) {
    throw new OrderError("CONFLICT", "Terlalu banyak pembuatan draf. Coba beberapa saat lagi.");
  }

  const activeDrafts = await db.order.count({
    where: { AND: [orderScope(actor), { status: "DRAFT" }] },
  });
  if (activeDrafts >= MAX_DRAFTS_PER_CLIENT) {
    throw new OrderError(
      "CONFLICT",
      `Anda sudah memiliki maksimal ${MAX_DRAFTS_PER_CLIENT} draf order aktif. Lanjutkan atau selesaikan draf yang ada terlebih dahulu.`,
    );
  }

  return orderService.createDraft(parsed.data.packageId);
}

export type ClientOrderDraft = {
  id: string;
  code: string;
  status:
    | "DRAFT"
    | "SUBMITTED"
    | "VERIFYING"
    | "NEEDS_REVISION"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "REJECTED"
    | "CANCELLED";
  packageNameSnapshot: string;
  priceSnapshot: number;
  submittedAt: Date | null;
  updatedAt: Date;
  fields: FormFieldDef[];
  inputValues: Record<string, string>;
  pkg: {
    id: string;
    slug: string;
    name: string;
    summary: string;
    priceNote: string | null;
    estimatedDays: string | null;
    category: { slug: string; name: string };
    requirements: {
      id: string;
      label: string;
      description: string | null;
      isRequired: boolean;
      acceptedMime: string[];
      maxFiles: number;
    }[];
  };
  documents: {
    id: string;
    kind: string;
    requirementId: string | null;
    createdAt: Date;
    file: {
      id: string;
      originalName: string;
      mimeType: string;
      sizeBytes: number;
    };
  }[];
};

export async function getClientOrderDraft(orderId: string): Promise<ClientOrderDraft | null> {
  const actor = await requireOrderActor();
  if (actor.role !== "CLIENT") return null;

  const order = await db.order.findFirst({
    where: { AND: [{ id: orderId }, orderScope(actor)] },
    select: {
      id: true,
      code: true,
      status: true,
      packageNameSnapshot: true,
      priceSnapshot: true,
      formData: true,
      submittedAt: true,
      updatedAt: true,
      package: {
        select: {
          id: true,
          slug: true,
          name: true,
          summary: true,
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
      documents: {
        where: { isArchived: false, kind: "REQUIREMENT" },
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

  return {
    id: order.id,
    code: order.code,
    status: order.status,
    packageNameSnapshot: order.packageNameSnapshot,
    priceSnapshot: order.priceSnapshot,
    submittedAt: order.submittedAt,
    updatedAt: order.updatedAt,
    fields,
    inputValues: toFormInputValues(order.formData, fields),
    pkg: {
      id: order.package.id,
      slug: order.package.slug,
      name: order.package.name,
      summary: order.package.summary,
      priceNote: order.package.priceNote,
      estimatedDays: order.package.estimatedDays,
      category: order.package.category,
      requirements: order.package.requirements,
    },
    documents: order.documents,
  };
}

export async function saveOrderForm(orderId: string, rawValues: Record<string, string>) {
  const actor = await ensureClientActor();
  const ipAddress = clientIp(await headers());

  return db.$transaction(async (tx) => {
    // Kunci baris order agar pengisian formulir tidak balapan dengan pengajuan order.
    await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE`;
    const order = await tx.order.findFirst({
      where: { AND: [{ id: orderId }, orderScope(actor)] },
      select: {
        id: true,
        status: true,
        clientId: true,
        package: { select: { formSchema: true } },
      },
    });
    if (!order) throw new OrderError("NOT_FOUND", "Order tidak ditemukan.");
    if (order.clientId !== actor.id) {
      throw new OrderError("FORBIDDEN", "Anda tidak berhak mengubah formulir order ini.");
    }
    if (order.status !== "DRAFT" && order.status !== "NEEDS_REVISION") {
      throw new OrderError("CONFLICT", "Formulir tidak dapat diubah pada status order saat ini.");
    }

    const fields = parseFormSchema(order.package.formSchema);
    const parsed = buildOrderFormSchema(fields).safeParse(rawValues);
    if (!parsed.success) {
      return {
        ok: false as const,
        errors: orderFormFieldErrors(parsed.error),
      };
    }

    await tx.order.update({
      where: { id: order.id },
      data: { formData: parsed.data },
    });
    // Data formulir tidak dicatat di ActivityLog (melindungi privasi klien).
    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "order.update_form",
        entityType: "Order",
        entityId: order.id,
        ipAddress,
      },
    });
    return { ok: true as const };
  });
}

export async function submitClientOrder(orderId: string) {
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
  if (order.status !== "DRAFT") {
    throw new OrderError("CONFLICT", "Order ini sudah diajukan atau tidak berstatus draf.");
  }

  const fields = parseFormSchema(order.package.formSchema);
  if (fields.length > 0) {
    const inputValues = toFormInputValues(order.formData, fields);
    const parsed = buildOrderFormSchema(fields).safeParse(inputValues);
    if (!parsed.success) {
      throw new OrderError(
        "INCOMPLETE",
        "Data formulir wajib belum lengkap. Periksa kembali langkah Isi Formulir.",
      );
    }
  }

  return orderService.transition({ orderId, to: "SUBMITTED" });
}
