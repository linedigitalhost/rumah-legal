import "server-only";

// Dokumen order dengan pelaku yang sudah diketahui. JANGAN panggil dari halaman atau server
// action: pakai documentService (document.service.ts), yang mengambil pelaku dari sesi.
import { createHash, randomUUID } from "node:crypto";

import type { DocumentKind, OrderStatus, Prisma } from "@/generated/prisma/client";
import { detectDocumentMime, extensionFor, safeFileName, uploadLimitBytes } from "@/lib/files";
import type { OrderActor } from "@/lib/order-status";
import { db } from "@/server/db";
import { assertId, OrderError, orderScope } from "@/server/services/order-core";
import { getStorage } from "@/server/storage";

/** Batas total dokumen per order (termasuk arsip) agar disk tidak bisa dipenuhi. */
export const MAX_DOCUMENTS_PER_ORDER = 200;

// PAYMENT_PROOF ditangani bersama invoice (task 5.2).
export type UploadKind = Extract<DocumentKind, "REQUIREMENT" | "RESULT">;

export type UploadInput = {
  orderId: string;
  kind: UploadKind;
  requirementId?: string | null;
  fileName: string;
  data: Uint8Array;
};

type LockedOrder = {
  status: OrderStatus;
  packageId: string;
  clientId: string;
  assigneeId: string | null;
};

// Klien mengubah persyaratan saat draf/perbaikan; staf mengubah hasil saat diproses.
function assertMayChange(actor: OrderActor, order: LockedOrder, kind: DocumentKind) {
  const admin = actor.role === "ADMIN" || actor.role === "SUPER_ADMIN";
  const allowed =
    kind === "REQUIREMENT"
      ? actor.role === "CLIENT" && order.clientId === actor.id
      : kind === "RESULT" && (admin || (actor.role === "STAFF" && order.assigneeId === actor.id));
  if (!allowed) throw new OrderError("FORBIDDEN", "Anda tidak berhak mengubah dokumen ini.");

  const open =
    kind === "REQUIREMENT"
      ? order.status === "DRAFT" || order.status === "NEEDS_REVISION"
      : order.status === "IN_PROGRESS";
  if (!open) {
    throw new OrderError("CONFLICT", "Dokumen tidak dapat diubah pada status order saat ini.");
  }
}

// Mengunci baris order: unggah/arsip tidak bisa balapan dengan perubahan status.
async function lockOrder(tx: Prisma.TransactionClient, actor: OrderActor, orderId: string) {
  await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE`;
  const order = await tx.order.findFirst({
    where: { AND: [{ id: orderId }, orderScope(actor)] },
    select: { status: true, packageId: true, clientId: true, assigneeId: true },
  });
  if (!order) throw new OrderError("NOT_FOUND", "Order tidak ditemukan.");
  return order;
}

export async function uploadDocument(
  actor: OrderActor,
  { orderId, kind, requirementId, fileName, data }: UploadInput,
  ipAddress: string | null = null,
) {
  assertId(orderId);
  if (requirementId != null) assertId(requirementId);
  const limit = uploadLimitBytes(process.env.UPLOAD_MAX_MB);
  if (data.byteLength === 0) throw new OrderError("INVALID", "File kosong.");
  if (data.byteLength > limit) {
    throw new OrderError("INVALID", `Ukuran file maksimal ${limit / 1024 / 1024} MB.`);
  }
  const mime = detectDocumentMime(data);
  if (!mime) {
    throw new OrderError(
      "INVALID",
      "Format file tidak didukung. Gunakan PDF, JPG, PNG, atau DOCX.",
    );
  }
  if (kind === "REQUIREMENT" && !requirementId) {
    throw new OrderError("INVALID", "Pilih syarat dokumen yang dipenuhi.");
  }

  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const key = `private/${now.getUTCFullYear()}/${month}/${randomUUID()}.${extensionFor(mime)}`;
  const storage = getStorage();
  await storage.put(key, data);

  try {
    return await db.$transaction(async (tx) => {
      const order = await lockOrder(tx, actor, orderId);
      assertMayChange(actor, order, kind);

      if (kind === "REQUIREMENT") {
        const requirement = await tx.packageRequirement.findFirst({
          where: { id: requirementId!, packageId: order.packageId },
          select: { acceptedMime: true, maxFiles: true },
        });
        if (!requirement) throw new OrderError("NOT_FOUND", "Syarat dokumen tidak ditemukan.");
        if (!requirement.acceptedMime.includes(mime)) {
          throw new OrderError("INVALID", "Format file tidak diterima untuk syarat dokumen ini.");
        }
        const used = await tx.orderDocument.count({
          where: { orderId, requirementId, isArchived: false },
        });
        if (used >= requirement.maxFiles) {
          throw new OrderError(
            "CONFLICT",
            `Syarat ini maksimal ${requirement.maxFiles} file. Hapus file lama terlebih dahulu.`,
          );
        }
      }
      if ((await tx.orderDocument.count({ where: { orderId } })) >= MAX_DOCUMENTS_PER_ORDER) {
        throw new OrderError("CONFLICT", "Jumlah dokumen order sudah mencapai batas.");
      }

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
      const document = await tx.orderDocument.create({
        data: {
          orderId,
          kind,
          requirementId: kind === "REQUIREMENT" ? requirementId : null,
          fileId: file.id,
        },
        select: { id: true, fileId: true },
      });
      // Nama file tidak dicatat: sering berisi data pribadi.
      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "document.upload",
          entityType: "Order",
          entityId: orderId,
          metadata: { documentId: document.id, kind },
          ipAddress,
        },
      });
      return document;
    });
  } catch (error) {
    await storage.delete(key);
    throw error;
  }
}

/** Dokumen tidak pernah dihapus permanen (ADR 0005), hanya diarsipkan. */
export async function archiveDocument(
  actor: OrderActor,
  documentId: string,
  ipAddress: string | null = null,
) {
  assertId(documentId);
  await db.$transaction(async (tx) => {
    const found = await tx.orderDocument.findFirst({
      where: { id: documentId, order: orderScope(actor) },
      select: { orderId: true },
    });
    if (!found) throw new OrderError("NOT_FOUND", "Dokumen tidak ditemukan.");
    const order = await lockOrder(tx, actor, found.orderId);
    const document = await tx.orderDocument.findUniqueOrThrow({
      where: { id: documentId },
      select: { kind: true, isArchived: true },
    });
    assertMayChange(actor, order, document.kind);
    if (document.isArchived) return;

    await tx.orderDocument.update({ where: { id: documentId }, data: { isArchived: true } });
    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "document.archive",
        entityType: "Order",
        entityId: found.orderId,
        metadata: { documentId, kind: document.kind },
        ipAddress,
      },
    });
  });
}

/**
 * File dokumen order yang boleh diunduh `actor`, atau null. Klien hanya melihat dokumen
 * aktif, dan dokumen hasil baru setelah order selesai.
 */
export async function getDownloadableFile(
  actor: OrderActor,
  fileId: string,
  ipAddress: string | null = null,
) {
  const clientOnly: Prisma.OrderDocumentWhereInput =
    actor.role === "CLIENT"
      ? { isArchived: false, OR: [{ kind: { not: "RESULT" } }, { order: { status: "COMPLETED" } }] }
      : {};
  const document = await db.orderDocument.findFirst({
    where: { AND: [{ fileId, order: orderScope(actor) }, clientOnly] },
    select: {
      id: true,
      orderId: true,
      file: {
        select: { storageKey: true, originalName: true, mimeType: true, sizeBytes: true },
      },
    },
  });
  if (document) {
    if (!(await getStorage().exists(document.file.storageKey))) return null;
    await db.activityLog.create({
      data: {
        actorId: actor.id,
        action: "document.download",
        entityType: "Order",
        entityId: document.orderId,
        metadata: { documentId: document.id },
        ipAddress,
      },
    });
    return document.file;
  }

  // Jalur bukti transfer invoice (T5.2): hanya ADMIN, SUPER_ADMIN, DIRECTOR, atau CLIENT pemilik order.
  const canViewAnyProof =
    actor.role === "ADMIN" || actor.role === "SUPER_ADMIN" || actor.role === "DIRECTOR";
  if (!canViewAnyProof && actor.role !== "CLIENT") {
    return null;
  }

  const invoice = await db.invoice.findFirst({
    where: {
      proofFileId: fileId,
      ...(canViewAnyProof ? {} : { order: { clientId: actor.id } }),
    },
    select: {
      id: true,
      number: true,
      proofFile: {
        select: { storageKey: true, originalName: true, mimeType: true, sizeBytes: true },
      },
    },
  });

  if (!invoice?.proofFile || !(await getStorage().exists(invoice.proofFile.storageKey))) {
    return null;
  }

  await db.activityLog.create({
    data: {
      actorId: actor.id,
      action: "invoice.download_proof",
      entityType: "Invoice",
      entityId: invoice.id,
      metadata: { number: invoice.number },
      ipAddress,
    },
  });
  return invoice.proofFile;
}
