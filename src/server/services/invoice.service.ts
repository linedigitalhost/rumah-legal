import "server-only";

import { createHash, randomUUID } from "node:crypto";

import { Prisma, type OrderStatus } from "@/generated/prisma/client";
import { detectDocumentMime, extensionFor, safeFileName, uploadLimitBytes } from "@/lib/files";
import {
  canTransitionInvoice,
  formatInvoiceNumber,
  invoicePeriod,
  isOrderBillable,
  UNBILLABLE_ORDER_MESSAGE,
} from "@/lib/invoice";
import { clampPage } from "@/lib/pagination";
import type { AppRole } from "@/lib/roles";
import type { InvoiceFormInput } from "@/lib/validation/invoice";
import { isValidRecordId } from "@/lib/validation/id";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import { rateLimit } from "@/server/rate-limit";
import { notifyAdminProofUploaded, notifyInvoiceEvent } from "@/server/services/invoice-notify";
import { requireOrderActor } from "@/server/services/order.service";
import { getStorage } from "@/server/storage";

// Layanan pengelolaan Invoice & Transfer Manual (C-06).
// - Hanya ADMIN dan SUPER_ADMIN yang boleh membuat, mengubah draf, menerbitkan,
//   membatalkan (VOID), menandai PAID, atau menolak bukti bayar.
// - DIRECTOR hanya dapat melihat (tanpa mutasi & tanpa mengunduh PDF invoice).
// - Klien pemilik order melihat invoice non-draf, mengunggah bukti bayar, dan mengunduh PDF miliknya.

export const INVOICE_MANAGERS: readonly AppRole[] = ["ADMIN", "SUPER_ADMIN"];
export const INVOICE_VIEWERS: readonly AppRole[] = ["ADMIN", "DIRECTOR", "SUPER_ADMIN"];

export class InvoiceServiceError extends Error {
  readonly code: "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "INVALID_INPUT";
  readonly field?: string;

  constructor(
    code: "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "INVALID_INPUT",
    message: string,
    field?: string,
  ) {
    super(message);
    this.code = code;
    this.field = field;
  }
}

async function requireInvoiceManager() {
  const actor = await requireRole(INVOICE_MANAGERS, "/admin/order");
  if (!INVOICE_MANAGERS.includes(actor.role)) {
    throw new InvoiceServiceError("FORBIDDEN", "Anda tidak berhak mengelola invoice.");
  }
  return actor;
}

function assertValidIdOrThrow(value: unknown, message = "Data tidak ditemukan.") {
  if (!isValidRecordId(value)) {
    throw new InvoiceServiceError("NOT_FOUND", message);
  }
}

async function nextInvoiceNumber(tx: Prisma.TransactionClient, now = new Date()): Promise<string> {
  const period = invoicePeriod(now);
  const rows = await tx.$queryRaw<{ value: number }[]>`
    INSERT INTO "Counter" ("key", "value")
    VALUES (${period.key}, 1)
    ON CONFLICT ("key") DO UPDATE SET "value" = "Counter"."value" + 1
    RETURNING "value"
  `;
  const seq = rows[0]?.value;
  if (!seq) {
    throw new Error("Counter gagal menghasilkan nomor urut invoice.");
  }
  return formatInvoiceNumber(period.year, period.month, seq);
}

async function assertOrderBillable(tx: Prisma.TransactionClient, invoiceId: string) {
  const { order } = await tx.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    select: { order: { select: { status: true } } },
  });
  if (!isOrderBillable(order.status)) {
    throw new InvoiceServiceError("CONFLICT", UNBILLABLE_ORDER_MESSAGE);
  }
}

export async function listInvoicesForOrderAdmin(orderId: string) {
  await requireRole(INVOICE_VIEWERS, "/admin/order");
  if (!isValidRecordId(orderId)) return [];

  return db.invoice.findMany({
    where: { orderId },
    orderBy: [{ createdAt: "desc" }],
    select: {
      id: true,
      number: true,
      amount: true,
      description: true,
      status: true,
      method: true,
      dueDate: true,
      issuedAt: true,
      paidAt: true,
      gatewayRef: true,
      proofFileId: true,
      proofRejectionNote: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export type AdminInvoiceFilter = "all" | "pending_proof" | "issued" | "paid" | "draft" | "void";

export async function listAllInvoicesAdmin({
  filter = "all",
  q = "",
  page = 1,
  pageSize = 20,
}: {
  filter?: AdminInvoiceFilter;
  q?: string;
  page?: number;
  pageSize?: number;
} = {}) {
  await requireRole(INVOICE_VIEWERS, "/admin/pembayaran");

  const cleanQ = q.trim();
  const safeSize = Math.min(Math.max(pageSize, 1), 50);

  const filterWhere: Prisma.InvoiceWhereInput =
    filter === "pending_proof"
      ? { status: "ISSUED", proofFileId: { not: null } }
      : filter === "issued"
        ? { status: "ISSUED" }
        : filter === "paid"
          ? { status: "PAID" }
          : filter === "draft"
            ? { status: "DRAFT" }
            : filter === "void"
              ? { status: "VOID" }
              : {};

  const searchWhere: Prisma.InvoiceWhereInput = cleanQ
    ? {
        OR: [
          { number: { contains: cleanQ, mode: "insensitive" } },
          { order: { code: { contains: cleanQ, mode: "insensitive" } } },
          { order: { client: { name: { contains: cleanQ, mode: "insensitive" } } } },
        ],
      }
    : {};

  const where: Prisma.InvoiceWhereInput = { AND: [filterWhere, searchWhere] };

  const [filteredTotal, pendingProofCount, issuedCount, paidCount] = await Promise.all([
    db.invoice.count({ where }),
    db.invoice.count({ where: { status: "ISSUED", proofFileId: { not: null } } }),
    db.invoice.count({ where: { status: "ISSUED" } }),
    db.invoice.count({ where: { status: "PAID" } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredTotal / safeSize));
  const clampedPage = Math.min(clampPage(page), totalPages);
  const skip = (clampedPage - 1) * safeSize;

  const items = await db.invoice.findMany({
    where,
    orderBy: [{ createdAt: "desc" }],
    skip,
    take: safeSize,
    select: {
      id: true,
      number: true,
      amount: true,
      status: true,
      method: true,
      dueDate: true,
      issuedAt: true,
      paidAt: true,
      proofFileId: true,
      proofRejectionNote: true,
      order: {
        select: {
          id: true,
          code: true,
          packageNameSnapshot: true,
          client: { select: { name: true, email: true } },
        },
      },
    },
  });

  return {
    items,
    total: filteredTotal,
    page: clampedPage,
    totalPages,
    counts: {
      pendingProof: pendingProofCount,
      issued: issuedCount,
      paid: paidCount,
    },
  };
}

export async function listInvoicesForClientOrder(orderId: string) {
  const actor = await requireOrderActor();
  if (actor.role !== "CLIENT" || !isValidRecordId(orderId)) return [];

  return db.invoice.findMany({
    where: {
      orderId,
      order: { clientId: actor.id },
      status: { in: ["ISSUED", "PAID", "VOID"] },
    },
    orderBy: [{ issuedAt: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      number: true,
      amount: true,
      description: true,
      status: true,
      method: true,
      dueDate: true,
      issuedAt: true,
      paidAt: true,
      proofFileId: true,
      proofRejectionNote: true,
    },
  });
}

export async function createOrderInvoice(
  orderId: string,
  input: InvoiceFormInput,
  { issueNow, ipAddress = null }: { issueNow: boolean; ipAddress?: string | null },
) {
  const actor = await requireInvoiceManager();
  assertValidIdOrThrow(orderId, "Order tidak ditemukan.");

  const now = new Date();
  const created = await db.$transaction(async (tx) => {
    const orders = await tx.$queryRaw<{ id: string; status: OrderStatus }[]>`
      SELECT "id", "status" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE
    `;
    const order = orders[0];
    if (!order) {
      throw new InvoiceServiceError("NOT_FOUND", "Order tidak ditemukan.");
    }
    if (!isOrderBillable(order.status)) {
      throw new InvoiceServiceError("CONFLICT", UNBILLABLE_ORDER_MESSAGE);
    }

    const number = await nextInvoiceNumber(tx, now);
    const inv = await tx.invoice.create({
      data: {
        number,
        orderId,
        amount: input.amount,
        description: input.description,
        status: issueNow ? "ISSUED" : "DRAFT",
        dueDate: input.dueDate,
        issuedAt: issueNow ? now : null,
      },
      select: { id: true, number: true, status: true, amount: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: issueNow ? "invoice.issue" : "invoice.create",
        entityType: "Invoice",
        entityId: inv.id,
        ipAddress,
        metadata: {
          number: inv.number,
          amount: inv.amount,
          status: inv.status,
        },
      },
    });

    return inv;
  });

  if (issueNow) {
    void notifyInvoiceEvent({ invoiceId: created.id, type: "ISSUED" });
  }
  return created;
}

export async function updateDraftInvoice(
  invoiceId: string,
  input: InvoiceFormInput,
  { issueNow, ipAddress = null }: { issueNow: boolean; ipAddress?: string | null },
) {
  const actor = await requireInvoiceManager();
  assertValidIdOrThrow(invoiceId, "Invoice tidak ditemukan.");

  const now = new Date();
  const updated = await db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ id: string; status: string; number: string }[]>`
      SELECT "id", "status", "number" FROM "Invoice" WHERE "id" = ${invoiceId} FOR UPDATE
    `;
    const existing = rows[0];
    if (!existing) {
      throw new InvoiceServiceError("NOT_FOUND", "Invoice tidak ditemukan.");
    }
    if (existing.status !== "DRAFT") {
      throw new InvoiceServiceError(
        "CONFLICT",
        "Hanya invoice berstatus Draf yang dapat disunting. Batalkan (Void) bila ingin mengganti.",
      );
    }

    if (issueNow) await assertOrderBillable(tx, invoiceId);

    const inv = await tx.invoice.update({
      where: { id: invoiceId },
      data: {
        amount: input.amount,
        description: input.description,
        dueDate: input.dueDate,
        ...(issueNow ? { status: "ISSUED", issuedAt: now } : {}),
      },
      select: { id: true, number: true, orderId: true, status: true, amount: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: issueNow ? "invoice.issue" : "invoice.update",
        entityType: "Invoice",
        entityId: inv.id,
        ipAddress,
        metadata: {
          number: inv.number,
          amount: inv.amount,
          status: inv.status,
        },
      },
    });

    return inv;
  });

  if (issueNow) {
    void notifyInvoiceEvent({ invoiceId: updated.id, type: "ISSUED" });
  }
  return updated;
}

export async function transitionInvoiceStatus(
  invoiceId: string,
  to: "ISSUED" | "VOID",
  ipAddress: string | null = null,
) {
  const actor = await requireInvoiceManager();
  assertValidIdOrThrow(invoiceId, "Invoice tidak ditemukan.");

  const now = new Date();
  const updated = await db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ id: string; status: string; number: string }[]>`
      SELECT "id", "status", "number" FROM "Invoice" WHERE "id" = ${invoiceId} FOR UPDATE
    `;
    const existing = rows[0];
    if (!existing) {
      throw new InvoiceServiceError("NOT_FOUND", "Invoice tidak ditemukan.");
    }

    const from = existing.status as "DRAFT" | "ISSUED" | "PAID" | "VOID";
    if (!canTransitionInvoice(from, to)) {
      throw new InvoiceServiceError(
        "CONFLICT",
        `Status invoice ${from} tidak dapat diubah ke ${to}.`,
      );
    }

    if (to === "ISSUED") await assertOrderBillable(tx, invoiceId);

    const inv = await tx.invoice.update({
      where: { id: invoiceId },
      data: {
        status: to,
        ...(to === "ISSUED" ? { issuedAt: now } : {}),
      },
      select: { id: true, number: true, orderId: true, status: true, amount: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: to === "ISSUED" ? "invoice.issue" : "invoice.void",
        entityType: "Invoice",
        entityId: inv.id,
        ipAddress,
        metadata: {
          number: inv.number,
          from,
          to,
        },
      },
    });

    return inv;
  });

  if (to === "ISSUED") {
    void notifyInvoiceEvent({ invoiceId: updated.id, type: "ISSUED" });
  }
  return updated;
}

/**
 * Unggah bukti transfer manual oleh klien pemilik order.
 * Memakai pemeriksaan magic-byte dan batas 10 MB yang sama dengan dokumen order (ADR 0004).
 */
export async function submitManualPaymentProof(
  invoiceId: string,
  {
    fileName,
    data,
    ipAddress = null,
  }: { fileName: string; data: Uint8Array; ipAddress?: string | null },
) {
  const actor = await requireOrderActor();
  if (actor.role !== "CLIENT") {
    throw new InvoiceServiceError(
      "FORBIDDEN",
      "Bukti transfer hanya dapat diunggah dari akun klien.",
    );
  }
  assertValidIdOrThrow(invoiceId, "Invoice tidak ditemukan.");
  if (!rateLimit(`payment-proof:${actor.id}`, 10, 15 * 60_000)) {
    throw new InvoiceServiceError(
      "CONFLICT",
      "Terlalu banyak unggahan. Silakan coba lagi dalam 15 menit.",
    );
  }

  const limit = uploadLimitBytes(process.env.UPLOAD_MAX_MB);
  if (data.byteLength === 0) {
    throw new InvoiceServiceError("INVALID_INPUT", "File bukti transfer kosong.", "proof");
  }
  if (data.byteLength > limit) {
    throw new InvoiceServiceError(
      "INVALID_INPUT",
      `Ukuran file maksimal ${limit / 1024 / 1024} MB.`,
      "proof",
    );
  }

  const mime = detectDocumentMime(data);
  if (!mime) {
    throw new InvoiceServiceError(
      "INVALID_INPUT",
      "Format file tidak didukung. Gunakan PDF, JPG, PNG, atau DOCX.",
      "proof",
    );
  }

  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const key = `private/payment-proofs/${now.getUTCFullYear()}/${month}/${randomUUID()}.${extensionFor(mime)}`;
  const storage = getStorage();
  await storage.put(key, data);

  let result: {
    id: string;
    number: string;
    amount: number;
    orderId: string;
    orderCode: string;
    previousProofFileId: string | null;
  };
  try {
    result = await db.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        {
          id: string;
          number: string;
          amount: number;
          status: string;
          orderId: string;
          clientId: string;
          proofFileId: string | null;
          orderCode: string;
        }[]
      >`
        SELECT i."id", i."number", i."amount", i."status", i."orderId", i."proofFileId", o."clientId", o."code" AS "orderCode"
        FROM "Invoice" i
        JOIN "Order" o ON o."id" = i."orderId"
        WHERE i."id" = ${invoiceId}
        FOR UPDATE
      `;
      const inv = rows[0];
      if (!inv || inv.clientId !== actor.id) {
        throw new InvoiceServiceError("NOT_FOUND", "Invoice tidak ditemukan.");
      }
      if (inv.status !== "ISSUED") {
        throw new InvoiceServiceError(
          "CONFLICT",
          "Bukti pembayaran hanya dapat diunggah untuk invoice berstatus Terbit.",
        );
      }
      await assertOrderBillable(tx, invoiceId);

      const file = await tx.storedFile.create({
        data: {
          storageKey: key,
          visibility: "PRIVATE",
          originalName: safeFileName(fileName, mime),
          mimeType: mime,
          sizeBytes: data.byteLength,
          checksum: createHash("sha256").update(data).digest("hex"),
          uploadedById: actor.id,
        },
        select: { id: true },
      });

      await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          proofFileId: file.id,
          method: "BANK_TRANSFER",
          proofRejectionNote: null,
        },
      });

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "invoice.upload_proof",
          entityType: "Invoice",
          entityId: invoiceId,
          ipAddress,
          metadata: { number: inv.number },
        },
      });

      return {
        id: inv.id,
        number: inv.number,
        amount: inv.amount,
        orderId: inv.orderId,
        orderCode: inv.orderCode,
        previousProofFileId: inv.proofFileId,
      };
    });
  } catch (error) {
    await storage.delete(key).catch(() => undefined);
    throw error;
  }

  const { previousProofFileId, ...uploaded } = result;
  await removeDetachedPaymentProof(previousProofFileId);

  void notifyAdminProofUploaded({
    orderId: result.orderId,
    orderCode: result.orderCode,
    invoiceNumber: result.number,
    amount: result.amount,
  });

  return uploaded;
}

/** Hanya ADMIN / SUPER_ADMIN yang dapat mengonfirmasi transfer manual menjadi PAID. */
export async function markInvoicePaidManual(invoiceId: string, ipAddress: string | null = null) {
  const actor = await requireInvoiceManager();
  assertValidIdOrThrow(invoiceId, "Invoice tidak ditemukan.");

  const now = new Date();
  const updated = await db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<
      { id: string; status: string; number: string; method: string | null }[]
    >`
      SELECT "id", "status", "number", "method" FROM "Invoice" WHERE "id" = ${invoiceId} FOR UPDATE
    `;
    const existing = rows[0];
    if (!existing) {
      throw new InvoiceServiceError("NOT_FOUND", "Invoice tidak ditemukan.");
    }
    const from = existing.status as "DRAFT" | "ISSUED" | "PAID" | "VOID";
    if (!canTransitionInvoice(from, "PAID")) {
      throw new InvoiceServiceError(
        "CONFLICT",
        "Hanya invoice berstatus Terbit yang dapat ditandai Lunas.",
      );
    }

    const inv = await tx.invoice.update({
      where: { id: invoiceId },
      data: {
        status: "PAID",
        paidAt: now,
        method:
          (existing.method as "BANK_TRANSFER" | "PAYMENT_GATEWAY" | "CASH" | null) ??
          "BANK_TRANSFER",
        proofRejectionNote: null,
      },
      select: {
        id: true,
        number: true,
        orderId: true,
        order: { select: { code: true } },
      },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "invoice.mark_paid",
        entityType: "Invoice",
        entityId: inv.id,
        ipAddress,
        metadata: { number: inv.number, from, to: "PAID" },
      },
    });

    return inv;
  });

  void notifyInvoiceEvent({ invoiceId: updated.id, type: "PAID" });
  return updated;
}

/** Hanya ADMIN / SUPER_ADMIN yang dapat menolak bukti transfer dengan alasan jelas. */
export async function rejectInvoicePaymentProof(
  invoiceId: string,
  reason: string,
  ipAddress: string | null = null,
) {
  const actor = await requireInvoiceManager();
  assertValidIdOrThrow(invoiceId, "Invoice tidak ditemukan.");

  const { updated, rejectedFileId } = await db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<
      { id: string; status: string; number: string; proofFileId: string | null }[]
    >`
      SELECT "id", "status", "number", "proofFileId" FROM "Invoice" WHERE "id" = ${invoiceId} FOR UPDATE
    `;
    const existing = rows[0];
    if (!existing) {
      throw new InvoiceServiceError("NOT_FOUND", "Invoice tidak ditemukan.");
    }
    if (existing.status !== "ISSUED") {
      throw new InvoiceServiceError(
        "CONFLICT",
        "Bukti pembayaran hanya dapat ditolak pada invoice berstatus Terbit.",
      );
    }
    if (!existing.proofFileId) {
      throw new InvoiceServiceError("CONFLICT", "Belum ada bukti transfer yang diunggah.");
    }

    const inv = await tx.invoice.update({
      where: { id: invoiceId },
      data: {
        proofFileId: null,
        proofRejectionNote: reason,
      },
      select: {
        id: true,
        number: true,
        orderId: true,
        order: { select: { code: true } },
      },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "invoice.reject_proof",
        entityType: "Invoice",
        entityId: inv.id,
        ipAddress,
        metadata: { number: inv.number, reason },
      },
    });

    return { updated: inv, rejectedFileId: existing.proofFileId };
  });

  await removeDetachedPaymentProof(rejectedFileId);
  void notifyInvoiceEvent({ invoiceId: updated.id, type: "PROOF_REJECTED", reason });
  return updated;
}

// Jalankan setelah transaksi invoice commit agar rollback tidak meninggalkan bukti aktif yang hilang.
async function removeDetachedPaymentProof(fileId: string | null): Promise<void> {
  if (!fileId) return;
  try {
    const detached = {
      id: fileId,
      visibility: "PRIVATE" as const,
      storageKey: { startsWith: "private/payment-proofs/" },
      invoiceProofs: { none: {} },
      orderDocument: null,
      propertyImages: { none: {} },
    };
    const file = await db.storedFile.findFirst({ where: detached, select: { storageKey: true } });
    if (!file) return;
    // Simpan metadata jika storage gagal agar berkas yang tertinggal masih bisa ditemukan.
    await getStorage().delete(file.storageKey);
    await db.storedFile.deleteMany({ where: detached });
  } catch (error) {
    console.error("[invoice] pembersihan bukti bayar gagal:", fileId, error);
  }
}

export type DownloadableInvoice = {
  id: string;
  number: string;
  amount: number;
  description: string | null;
  status: "DRAFT" | "ISSUED" | "PAID" | "VOID";
  method: "BANK_TRANSFER" | "PAYMENT_GATEWAY" | "CASH" | null;
  dueDate: Date | null;
  issuedAt: Date | null;
  paidAt: Date | null;
  createdAt: Date;
  order: {
    code: string;
    packageNameSnapshot: string;
    clientId: string;
    client: { name: string; email: string };
  };
};

/**
 * Mengambil data invoice untuk unduh PDF (ADR 0004 / C-06).
 * Diizinkan HANYA untuk ADMIN, SUPER_ADMIN, atau CLIENT pemilik order (khusus status non-DRAFT).
 * DIRECTOR hanya melihat di UI dan tidak berhak mengunduh PDF.
 */
export async function getInvoiceForPdfDownload(
  actor: { id: string; role: AppRole },
  invoiceId: string,
  ipAddress: string | null = null,
): Promise<DownloadableInvoice | null> {
  if (!isValidRecordId(invoiceId)) return null;

  const isAdmin = actor.role === "ADMIN" || actor.role === "SUPER_ADMIN";
  const isClient = actor.role === "CLIENT";
  if (!isAdmin && !isClient) {
    return null;
  }

  const invoice = await db.invoice.findFirst({
    where: {
      id: invoiceId,
      ...(isClient ? { order: { clientId: actor.id }, status: { not: "DRAFT" } } : {}),
    },
    select: {
      id: true,
      number: true,
      amount: true,
      description: true,
      status: true,
      method: true,
      dueDate: true,
      issuedAt: true,
      paidAt: true,
      createdAt: true,
      order: {
        select: {
          code: true,
          packageNameSnapshot: true,
          clientId: true,
          client: { select: { name: true, email: true } },
        },
      },
    },
  });

  if (!invoice) return null;

  await db.activityLog.create({
    data: {
      actorId: actor.id,
      action: "invoice.download_pdf",
      entityType: "Invoice",
      entityId: invoice.id,
      ipAddress,
      metadata: { number: invoice.number },
    },
  });

  return invoice;
}
