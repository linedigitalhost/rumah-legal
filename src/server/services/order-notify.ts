import "server-only";

import type { OrderStatus } from "@/generated/prisma/client";
import {
  buildAdminOrderSubmittedNotification,
  buildOrderStatusNotification,
} from "@/lib/order-notifications";
import { db } from "@/server/db";
import { sendMail } from "@/server/email/mailer";

/**
 * Mengirim email notifikasi ke klien (dan admin saat pengajuan baru) setelah transaksi
 * transisi status order selesai. Kegagalan kirim email tidak pernah menggagalkan transaksi.
 */
export async function notifyOrderStatusChange(params: {
  orderId: string;
  code: string;
  from: OrderStatus;
  to: OrderStatus;
  note?: string | null;
}) {
  if (params.from === params.to) return;

  try {
    const order = await db.order.findUnique({
      where: { id: params.orderId },
      select: {
        packageNameSnapshot: true,
        client: { select: { name: true, email: true } },
      },
    });
    if (!order) return;

    const clientMail = buildOrderStatusNotification({
      code: params.code,
      packageName: order.packageNameSnapshot,
      clientName: order.client.name,
      to: params.to,
      note: params.note,
    });

    await sendMail({
      to: order.client.email,
      subject: clientMail.subject,
      text: clientMail.text,
      html: clientMail.html,
    });

    if (params.to === "SUBMITTED") {
      const adminTo = process.env.LEAD_NOTIFY_EMAIL || process.env.NEXT_PUBLIC_CONTACT_EMAIL;
      if (adminTo) {
        const adminNotice = buildAdminOrderSubmittedNotification({
          orderId: params.orderId,
          code: params.code,
          packageName: order.packageNameSnapshot,
        });
        await sendMail({
          to: adminTo,
          subject: adminNotice.subject,
          text: adminNotice.text,
        });
      }
    }
  } catch (error) {
    console.error(
      "[order-notify] gagal menyiapkan notifikasi email order:",
      error instanceof Error ? error.message : error,
    );
  }
}
