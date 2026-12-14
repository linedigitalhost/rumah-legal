import { Readable } from "node:stream";

import { headers } from "next/headers";
import { connection } from "next/server";

import {
  attachmentDisposition,
  inlineImageDisposition,
  THUMBNAIL_WIDTH,
  thumbnailKey,
} from "@/lib/files";
import { isStaffRole } from "@/lib/roles";
import { getCurrentUser } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import { getDownloadableFile } from "@/server/services/document-core";
import { getPublicFile } from "@/server/services/public-file.service";
import { getStorage } from "@/server/storage";

const PRIVATE = { "Cache-Control": "private, no-store" };
const PUBLIC_IMAGE_HEADERS = {
  "Cache-Control": "public, max-age=31536000, immutable",
  "X-Content-Type-Options": "nosniff",
};
const deny = (status: number, message: string) =>
  new Response(message, { status, headers: PRIVATE });

// Unduh dokumen order (PRIVATE, berautentikasi) dan gambar konten publik (PUBLIC WebP, ADR 0004).
export async function GET(request: Request, context: RouteContext<"/api/files/[id]">) {
  await connection();
  const { id } = await context.params;

  const publicFile = await getPublicFile(id);
  if (publicFile) {
    const storage = getStorage();
    // Hanya satu ukuran kecil yang tersedia; nilai `w` lain memberi gambar asli.
    const wantsThumbnail = new URL(request.url).searchParams.get("w") === String(THUMBNAIL_WIDTH);
    const small = thumbnailKey(publicFile.storageKey);
    const useThumbnail = wantsThumbnail && (await storage.exists(small));
    const key = useThumbnail ? small : publicFile.storageKey;
    if (!useThumbnail && !(await storage.exists(key))) return deny(404, "File tidak ditemukan.");
    const stream = await storage.getStream(key);
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      headers: {
        ...PUBLIC_IMAGE_HEADERS,
        "Content-Type": publicFile.mimeType,
        ...(useThumbnail ? {} : { "Content-Length": String(publicFile.sizeBytes) }),
        "Content-Disposition": inlineImageDisposition(publicFile.originalName),
      },
    });
  }

  const user = await getCurrentUser();
  if (!user) return deny(401, "Silakan masuk terlebih dahulu.");
  if (isStaffRole(user.role) && !user.twoFactorEnabled) {
    return deny(403, "Aktifkan verifikasi dua langkah terlebih dahulu.");
  }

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
