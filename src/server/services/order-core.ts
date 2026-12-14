import "server-only";

// Logika order dengan pelaku yang sudah diketahui. JANGAN panggil dari halaman atau server
// action: pakai orderService (order.service.ts), yang mengambil pelaku dari sesi.
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { formatOrderCode, orderPeriod } from "@/lib/order-code";
import { findTransition, mayPerform, NOTE_MAX, type OrderActor } from "@/lib/order-status";
import { db } from "@/server/db";

export type OrderErrorCode = "NOT_FOUND" | "FORBIDDEN" | "CONFLICT" | "INCOMPLETE" | "INVALID";

export class OrderError extends Error {
  readonly code: OrderErrorCode;

  constructor(code: OrderErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export const MAX_DRAFTS_PER_CLIENT = 10;

/** Argumen server action bisa dipalsukan (mis. objek filter Prisma), jadi tipe id diperiksa. */
export function assertId(value: unknown): asserts value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > 40) {
    throw new OrderError("NOT_FOUND", "Data tidak ditemukan.");
  }
}

/**
 * Batas data per peran (ARCHITECTURE.md §4). Pakai di SETIAP query order dan dokumennya.
 * Peran yang tidak dikenal hanya mendapat order miliknya sendiri.
 */
export function orderScope(actor: OrderActor): Prisma.OrderWhereInput {
  if (actor.role === "ADMIN" || actor.role === "SUPER_ADMIN" || actor.role === "DIRECTOR") {
    return {};
  }
  if (actor.role === "STAFF") return { assigneeId: actor.id };
  return { clientId: actor.id };
}

export async function createDraft(
  actor: OrderActor,
  packageId: string,
  ipAddress: string | null = null,
  now = new Date(),
) {
  if (actor.role !== "CLIENT") {
    throw new OrderError("FORBIDDEN", "Order hanya dapat dibuat dari akun klien.");
  }
  const pkg = await db.servicePackage.findFirst({
    where: { id: packageId, isActive: true, category: { isActive: true } },
    select: { id: true, name: true, priceFrom: true },
  });
  if (!pkg) throw new OrderError("NOT_FOUND", "Paket layanan tidak tersedia.");

  const period = orderPeriod(now);
  return db.$transaction(async (tx) => {
    // Kunci baris pengguna agar permintaan bersamaan tidak melewati batas draf.
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${actor.id} FOR NO KEY UPDATE`;
    const drafts = await tx.order.count({ where: { clientId: actor.id, status: "DRAFT" } });
    if (drafts >= MAX_DRAFTS_PER_CLIENT) {
      throw new OrderError(
        "CONFLICT",
        `Anda sudah memiliki maksimal ${MAX_DRAFTS_PER_CLIENT} draf order aktif. Lanjutkan atau selesaikan draf yang ada terlebih dahulu.`,
      );
    }
    // Satu pernyataan: baris penghitung terkunci, jadi nomor tidak bisa dobel.
    const [counter] = await tx.$queryRaw<[{ value: number }]>`
      INSERT INTO "Counter" ("key", "value") VALUES (${`order:${period}`}, 1)
      ON CONFLICT ("key") DO UPDATE SET "value" = "Counter"."value" + 1
      RETURNING "value"
    `;
    const order = await tx.order.create({
      data: {
        code: formatOrderCode(period, counter.value),
        clientId: actor.id,
        packageId: pkg.id,
        packageNameSnapshot: pkg.name,
        priceSnapshot: pkg.priceFrom,
      },
      select: { id: true, code: true },
    });
    await tx.orderStatusHistory.create({
      data: { orderId: order.id, toStatus: "DRAFT", changedById: actor.id },
    });
    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "order.create",
        entityType: "Order",
        entityId: order.id,
        ipAddress,
      },
    });
    return order;
  });
}

async function assertDocumentsComplete(
  tx: Prisma.TransactionClient,
  orderId: string,
  packageId: string,
) {
  const missing = await tx.packageRequirement.findMany({
    where: {
      packageId,
      isRequired: true,
      documents: { none: { orderId, kind: "REQUIREMENT", isArchived: false } },
    },
    orderBy: { sortOrder: "asc" },
    select: { label: true },
  });
  if (missing.length > 0) {
    throw new OrderError(
      "INCOMPLETE",
      `Dokumen wajib belum lengkap: ${missing.map((item) => item.label).join(", ")}.`,
    );
  }
}

export type TransitionInput = { orderId: string; to: OrderStatus; note?: string | null };

export async function transitionOrder(
  actor: OrderActor,
  { orderId, to, note }: TransitionInput,
  ipAddress: string | null = null,
) {
  assertId(orderId);
  const text = note?.trim() || null;
  if (text && text.length > NOTE_MAX) {
    throw new OrderError("INVALID", `Catatan maksimal ${NOTE_MAX} karakter.`);
  }

  return db.$transaction(async (tx) => {
    // Kunci baris order: dua perubahan bersamaan diproses bergantian, yang kedua
    // membaca status terbaru. Unggah/arsip dokumen juga harus mengunci baris ini.
    await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE`;
    const order = await tx.order.findFirst({
      where: { AND: [{ id: orderId }, orderScope(actor)] },
      select: {
        id: true,
        code: true,
        status: true,
        clientId: true,
        assigneeId: true,
        packageId: true,
      },
    });
    // Order di luar hak akses dijawab sama dengan yang tidak ada.
    if (!order) throw new OrderError("NOT_FOUND", "Order tidak ditemukan.");

    const rule = findTransition(order.status, to);
    if (!rule) {
      throw new OrderError("CONFLICT", "Status order tidak dapat diubah ke status tersebut.");
    }
    if (!mayPerform(rule, actor, order)) {
      throw new OrderError("FORBIDDEN", "Anda tidak berhak melakukan perubahan status ini.");
    }
    if (rule.noteRequired && !text) {
      throw new OrderError("INVALID", "Catatan wajib diisi.");
    }
    if (rule.requiresDocuments) await assertDocumentsComplete(tx, order.id, order.packageId);
    if (rule.requiresResult) {
      const results = await tx.orderDocument.count({
        where: { orderId: order.id, kind: "RESULT", isArchived: false },
      });
      if (results === 0) {
        throw new OrderError("INCOMPLETE", "Unggah dokumen hasil sebelum menyelesaikan order.");
      }
    }

    const now = new Date();
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: to,
        ...(to === "SUBMITTED" && { submittedAt: now }),
        ...(to === "COMPLETED" && { completedAt: now }),
      },
    });
    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: to,
        note: text, // tampil ke klien
        changedById: actor.id,
      },
    });
    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "order.status_change",
        entityType: "Order",
        entityId: order.id,
        metadata: { from: order.status, to },
        ipAddress,
      },
    });
    return { id: order.id, code: order.code, from: order.status, to };
  });
}
