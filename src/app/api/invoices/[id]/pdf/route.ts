import { headers } from "next/headers";
import { connection } from "next/server";

import { attachmentDisposition } from "@/lib/files";
import { isStaffRole } from "@/lib/roles";
import { getCurrentUser } from "@/server/auth/session";
import { clientIp } from "@/server/rate-limit";
import { generateInvoicePdf } from "@/server/services/invoice-pdf";
import { getInvoiceForPdfDownload } from "@/server/services/invoice.service";

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

const deny = (status: number, message: string) =>
  new Response(message, { status, headers: PRIVATE_HEADERS });

export async function GET(_request: Request, context: RouteContext<"/api/invoices/[id]/pdf">) {
  await connection();
  const user = await getCurrentUser();
  if (!user) return deny(401, "Silakan masuk terlebih dahulu.");
  if (isStaffRole(user.role) && !user.twoFactorEnabled) {
    return deny(403, "Aktifkan verifikasi dua langkah terlebih dahulu.");
  }

  // C-06: DIRECTOR hanya melihat; hanya ADMIN, SUPER_ADMIN, atau CLIENT pemilik order yang boleh mengunduh PDF.
  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN" && user.role !== "CLIENT") {
    return deny(403, "Anda tidak berhak mengunduh dokumen invoice.");
  }

  const { id } = await context.params;
  const invoice = await getInvoiceForPdfDownload(user, id, clientIp(await headers()));
  if (!invoice) {
    return deny(404, "Invoice tidak ditemukan.");
  }

  const pdfBytes = await generateInvoicePdf(invoice);
  const safeName = `${invoice.number.replaceAll("/", "-")}.pdf`;

  return new Response(Buffer.from(pdfBytes), {
    headers: {
      ...PRIVATE_HEADERS,
      "Content-Type": "application/pdf",
      "Content-Length": String(pdfBytes.byteLength),
      "Content-Disposition": attachmentDisposition(safeName),
    },
  });
}
