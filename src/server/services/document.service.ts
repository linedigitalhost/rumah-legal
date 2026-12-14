import "server-only";

import { headers } from "next/headers";

import { clientIp, rateLimit } from "@/server/rate-limit";
import { archiveDocument, type UploadInput, uploadDocument } from "@/server/services/document-core";
import { OrderError } from "@/server/services/order-core";
import { requireOrderActor } from "@/server/services/order.service";

// Panggil dari server action. Unduhan lewat /api/files/[id].
export const documentService = {
  async upload(input: UploadInput) {
    const actor = await requireOrderActor();
    if (!rateLimit(`upload:${actor.id}`, 60, 15 * 60_000)) {
      throw new OrderError("CONFLICT", "Terlalu banyak unggahan. Coba lagi beberapa menit lagi.");
    }
    return uploadDocument(actor, input, clientIp(await headers()));
  },

  async archive(documentId: string) {
    const actor = await requireOrderActor();
    return archiveDocument(actor, documentId, clientIp(await headers()));
  },
};
