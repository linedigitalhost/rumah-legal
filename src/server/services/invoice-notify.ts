import "server-only";

import {
  buildAdminProofUploadedNotification,
  buildInvoiceNotification,
  type InvoiceEmailType,
} from "@/lib/invoice-notifications";
import { formatRupiah } from "@/lib/money";
import { db } from "@/server/db";
import { sendMail } from "@/server/email/mailer";
import { listActiveBankAccounts } from "@/server/services/bank-account.service";

/**
 * Mengirim notifikasi email tagihan kepada klien (terbit, diterima/lunas, bukti ditolak)
 * setelah transaksi database selesai. Gagal kirim SMTP tidak membatalkan transaksi.
 */
export async function notifyInvoiceEvent(params: {
  invoiceId: string;
  type: InvoiceEmailType;
  reason?: string | null;
}) {
  try {
    const invoice = await db.invoice.findUnique({
      where: { id: params.invoiceId },
      select: {
        number: true,
        amount: true,
        dueDate: true,
        order: {
          select: {
            code: true,
            packageNameSnapshot: true,
            client: { select: { name: true, email: true } },
          },
        },
      },
    });
    if (!invoice) return;

    const bankAccounts = params.type === "ISSUED" ? await listActiveBankAccounts() : [];
    const mail = buildInvoiceNotification({
      type: params.type,
      invoiceNumber: invoice.number,
      orderCode: invoice.order.code,
      packageName: invoice.order.packageNameSnapshot,
      amount: invoice.amount,
      clientName: invoice.order.client.name,
      dueDate: invoice.dueDate,
      reason: params.reason,
      bankAccounts,
    });

    await sendMail({
      to: invoice.order.client.email,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
  } catch (error) {
    console.error(
      "[invoice-notify] gagal menyiapkan email invoice:",
      error instanceof Error ? error.message : error,
    );
  }
}

export async function notifyAdminProofUploaded(params: {
  orderId: string;
  orderCode: string;
  invoiceNumber: string;
  amount: number;
}) {
  try {
    const adminTo = process.env.LEAD_NOTIFY_EMAIL || process.env.NEXT_PUBLIC_CONTACT_EMAIL;
    if (!adminTo) return;
    const mail = buildAdminProofUploadedNotification(params);
    await sendMail({ to: adminTo, subject: mail.subject, text: mail.text });
  } catch (error) {
    console.error(
      "[invoice-notify] gagal menyiapkan email notifikasi bukti bayar admin:",
      error instanceof Error ? error.message : error,
    );
  }
}

export async function notifyAdminUnexpectedPayment(params: {
  orderCode: string;
  invoiceNumber: string;
  amount: number;
}) {
  const adminTo = process.env.LEAD_NOTIFY_EMAIL || process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  if (!adminTo) return;
  await sendMail({
    to: adminTo,
    subject: `[Perlu diperiksa] Pembayaran tidak terduga ${params.invoiceNumber}`,
    text: [
      `Midtrans melaporkan pembayaran untuk invoice ${params.invoiceNumber} (order ${params.orderCode}, ${formatRupiah(params.amount)}),`,
      "padahal invoice itu sudah lunas atau dibatalkan.",
      "",
      "Periksa dasbor Midtrans dan lakukan pengembalian dana bila perlu.",
    ].join("\n"),
  });
}
