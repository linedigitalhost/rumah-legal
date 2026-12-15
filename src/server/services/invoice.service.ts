import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { canTransitionInvoice, formatInvoiceNumber, invoicePeriod } from "@/lib/invoice";
import type { AppRole } from "@/lib/roles";
import type { InvoiceFormInput } from "@/lib/validation/invoice";
import { isValidRecordId } from "@/lib/validation/id";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import { requireOrderActor } from "@/server/services/order.service";

// Layanan pengelolaan Invoice (C-06).
// - Hanya ADMIN dan SUPER_ADMIN yang boleh membuat, mengubah draf, menerbitkan, atau membatalkan (VOID).
// - DIRECTOR hanya dapat melihat (tanpa mutasi & tanpa mengunduh PDF).
// - Klien pemilik order melihat invoice non-draf (ISSUED/PAID/VOID) dan dapat mengunduh PDF miliknya.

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

export async function listInvoicesForOrderAdmin(orderId: string) {
  const actor = await requireRole(INVOICE_VIEWERS, "/admin/order");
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
      proofFileId: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  void actor;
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
  return db.$transaction(async (tx) => {
    const orders = await tx.$queryRaw<{ id: string; status: string }[]>`
      SELECT "id", "status" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE
    `;
    const order = orders[0];
    if (!order) {
      throw new InvoiceServiceError("NOT_FOUND", "Order tidak ditemukan.");
    }
    if (order.status === "CANCELLED") {
      throw new InvoiceServiceError(
        "CONFLICT",
        "Tidak dapat membuat invoice untuk order yang sudah dibatalkan.",
      );
    }

    const number = await nextInvoiceNumber(tx, now);
    const created = await tx.invoice.create({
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
        entityId: created.id,
        ipAddress,
        metadata: {
          number: created.number,
          amount: created.amount,
          status: created.status,
        },
      },
    });

    return created;
  });
}

export async function updateDraftInvoice(
  invoiceId: string,
  input: InvoiceFormInput,
  { issueNow, ipAddress = null }: { issueNow: boolean; ipAddress?: string | null },
) {
  const actor = await requireInvoiceManager();
  assertValidIdOrThrow(invoiceId, "Invoice tidak ditemukan.");

  const now = new Date();
  return db.$transaction(async (tx) => {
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

    const updated = await tx.invoice.update({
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
        entityId: updated.id,
        ipAddress,
        metadata: {
          number: updated.number,
          amount: updated.amount,
          status: updated.status,
        },
      },
    });

    return updated;
  });
}

export async function transitionInvoiceStatus(
  invoiceId: string,
  to: "ISSUED" | "VOID",
  ipAddress: string | null = null,
) {
  const actor = await requireInvoiceManager();
  assertValidIdOrThrow(invoiceId, "Invoice tidak ditemukan.");

  const now = new Date();
  return db.$transaction(async (tx) => {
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

    const updated = await tx.invoice.update({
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
        entityId: updated.id,
        ipAddress,
        metadata: {
          number: updated.number,
          from,
          to,
        },
      },
    });

    return updated;
  });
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
