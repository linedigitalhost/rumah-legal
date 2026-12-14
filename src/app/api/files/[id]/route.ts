import { Readable } from "node:stream";

import { headers } from "next/headers";
import { connection } from "next/server";

import { attachmentDisposition } from "@/lib/files";
import { isStaffRole } from "@/lib/roles";
import { getCurrentUser } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import { getDownloadableFile } from "@/server/services/document-core";
import { getStorage } from "@/server/storage";

const PRIVATE = { "Cache-Control": "private, no-store" };
const deny = (status: number, message: string) =>
  new Response(message, { status, headers: PRIVATE });

// Unduh dokumen order (ADR 0004). File publik (properti, artikel) menyusul di Tahap 4.
export async function GET(_request: Request, context: RouteContext<"/api/files/[id]">) {
  await connection();
  const user = await getCurrentUser();
  if (!user) return deny(401, "Silakan masuk terlebih dahulu.");
  if (isStaffRole(user.role) && !user.twoFactorEnabled) {
    return deny(403, "Aktifkan verifikasi dua langkah terlebih dahulu.");
  }

  const { id } = await context.params;
  const file = await getDownloadableFile(user, id, clientIp(await headers()));
  // Tidak ada dan tidak berhak dijawab sama.
  if (!file) return deny(404, "File tidak ditemukan.");

  const stream = await getStorage().getStream(file.storageKey);
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    headers: {
      ...PRIVATE,
      "Content-Type": file.mimeType,
      "Content-Length": String(file.sizeBytes),
      "Content-Disposition": attachmentDisposition(file.originalName),
    },
  });
}
