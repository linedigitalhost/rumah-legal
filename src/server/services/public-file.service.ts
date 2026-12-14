import "server-only";

import { createHash, randomUUID } from "node:crypto";

import sharp from "sharp";

import {
  detectRasterImageMime,
  safeWebpFileName,
  THUMBNAIL_WIDTH,
  thumbnailKey,
  uploadLimitBytes,
} from "@/lib/files";
import type { AppRole } from "@/lib/roles";
import { isValidRecordId } from "@/lib/validation/id";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import { getStorage } from "@/server/storage";

// Pipeline gambar publik (ADR 0004):
// Hanya JPG/PNG (berdasarkan magic bytes), dikonversi ke WebP dan EXIF dibersihkan via sharp,
// lalu disimpan sebagai StoredFile berstatus PUBLIC.

export const PUBLIC_IMAGE_MANAGERS: readonly AppRole[] = ["ADMIN", "SUPER_ADMIN"];

const MAX_INPUT_PIXELS = 40_000_000;
const MAX_OUTPUT_DIMENSION = 2000;

export class PublicFileError extends Error {
  readonly code: "FORBIDDEN" | "INVALID_TYPE" | "TOO_LARGE" | "NOT_FOUND" | "PROCESSING_FAILED";

  constructor(
    code: "FORBIDDEN" | "INVALID_TYPE" | "TOO_LARGE" | "NOT_FOUND" | "PROCESSING_FAILED",
    message: string,
  ) {
    super(message);
    this.code = code;
  }
}

export async function processPublicRasterImage(data: Uint8Array): Promise<Uint8Array> {
  const limit = uploadLimitBytes(process.env.UPLOAD_MAX_MB);
  if (data.byteLength === 0) {
    throw new PublicFileError("INVALID_TYPE", "File gambar kosong.");
  }
  if (data.byteLength > limit) {
    throw new PublicFileError(
      "TOO_LARGE",
      `Ukuran gambar melebihi batas ${Math.round(limit / (1024 * 1024))} MB.`,
    );
  }

  const detectedMime = detectRasterImageMime(data);
  if (!detectedMime) {
    throw new PublicFileError(
      "INVALID_TYPE",
      "Format gambar harus JPG atau PNG asli (SVG dan format lain tidak diterima).",
    );
  }

  try {
    // `.rotate()` menerapkan orientasi EXIF ke piksel terlebih dahulu, lalu sharp otomatis
    // menghapus seluruh metadata EXIF/GPS/XMP karena `.keepMetadata()` tidak dipanggil.
    const webpBuffer = await sharp(Buffer.from(data), { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({
        width: MAX_OUTPUT_DIMENSION,
        height: MAX_OUTPUT_DIMENSION,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();

    return new Uint8Array(webpBuffer);
  } catch {
    throw new PublicFileError(
      "PROCESSING_FAILED",
      "Gambar tidak dapat diproses. Pastikan file JPG atau PNG tidak rusak.",
    );
  }
}

export async function uploadPublicImage(input: {
  fileName: string;
  data: Uint8Array;
  ipAddress?: string | null;
}) {
  const actor = await requireRole(PUBLIC_IMAGE_MANAGERS, "/admin/konten");
  if (!PUBLIC_IMAGE_MANAGERS.includes(actor.role)) {
    throw new PublicFileError("FORBIDDEN", "Anda tidak berhak mengunggah gambar publik.");
  }

  const webpData = await processPublicRasterImage(input.data);
  const checksum = createHash("sha256").update(webpData).digest("hex");
  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const storageKey = `public/${year}/${month}/${randomUUID()}.webp`;
  const cleanName = safeWebpFileName(input.fileName);

  const storage = getStorage();
  const thumbnail = await sharp(webpData)
    .resize({ width: THUMBNAIL_WIDTH, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();
  await storage.put(storageKey, webpData);

  try {
    await storage.put(thumbnailKey(storageKey), new Uint8Array(thumbnail));

    const file = await db.$transaction(async (tx) => {
      const created = await tx.storedFile.create({
        data: {
          storageKey,
          mimeType: "image/webp",
          sizeBytes: webpData.byteLength,
          originalName: cleanName,
          checksum,
          visibility: "PUBLIC",
          uploadedById: actor.id,
        },
        select: { id: true, originalName: true, sizeBytes: true, mimeType: true },
      });

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "file.upload_public",
          entityType: "StoredFile",
          entityId: created.id,
          ipAddress: input.ipAddress ?? null,
          metadata: {
            originalName: cleanName,
            mimeType: "image/webp",
            sizeBytes: webpData.byteLength,
          },
        },
      });

      return created;
    });

    return {
      ...file,
      url: `/api/files/${file.id}`,
    };
  } catch (error) {
    await storage.delete(storageKey).catch(() => undefined);
    await storage.delete(thumbnailKey(storageKey)).catch(() => undefined);
    throw error;
  }
}

/** Mengambil metadata gambar publik berstatus PUBLIC (aman diakses tanpa sesi). */
export async function getPublicFile(fileId: string) {
  if (!isValidRecordId(fileId)) return null;

  return db.storedFile.findFirst({
    where: {
      id: fileId,
      visibility: "PUBLIC",
      mimeType: "image/webp",
    },
    select: {
      id: true,
      storageKey: true,
      mimeType: true,
      sizeBytes: true,
      originalName: true,
    },
  });
}

/** Memastikan ID gambar merujuk ke StoredFile PUBLIC yang ada di database. */
export async function ensurePublicImageExists(fileId: string): Promise<boolean> {
  if (!isValidRecordId(fileId)) return false;
  const count = await db.storedFile.count({
    where: { id: fileId, visibility: "PUBLIC" },
  });
  return count > 0;
}

/**
 * Menghapus gambar publik yang sudah tidak dipakai di mana pun. Gambar publik bisa dibuka
 * siapa saja yang punya tautannya, jadi foto yang dihapus tidak boleh tertinggal (UU PDP).
 * Panggil hanya untuk gambar yang baru saja dilepas, setelah perubahan tersimpan.
 */
export async function deleteUnusedPublicImages(fileIds: (string | null)[]): Promise<void> {
  for (const id of new Set(fileIds)) {
    if (!id || !isValidRecordId(id)) continue;
    try {
      const uses = await Promise.all([
        db.propertyImage.count({ where: { fileId: id } }),
        db.testimonial.count({ where: { photoId: id } }),
        db.teamMember.count({ where: { photoId: id } }),
        db.article.count({
          where: {
            OR: [{ coverImageId: id }, { contentHtml: { contains: `/api/files/${id}"` } }],
          },
        }),
      ]);
      if (uses.some((n) => n > 0)) continue;

      const file = await db.storedFile.findFirst({
        where: { id, visibility: "PUBLIC" },
        select: { storageKey: true },
      });
      if (!file) continue;

      await db.storedFile.delete({ where: { id } });
      await getStorage().delete(file.storageKey);
      await getStorage().delete(thumbnailKey(file.storageKey));
    } catch (error) {
      // Perubahan utama sudah tersimpan; kegagalan bersih-bersih cukup dicatat.
      console.error("[file] gagal menghapus gambar tak terpakai:", id, error);
    }
  }
}
