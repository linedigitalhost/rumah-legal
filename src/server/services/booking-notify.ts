import "server-only";

import { buildBookingNotification, type BookingEmailType } from "@/lib/booking-notifications";
import { sendMail } from "@/server/email/mailer";
import { db } from "@/server/db";

function baseSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

function adminInboxEmail() {
  return (
    process.env.LEAD_NOTIFY_EMAIL?.trim() || process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null
  );
}

export async function notifyBookingEvent({
  bookingId,
  event,
  reason,
}: {
  bookingId: string;
  event: "CREATED" | "CANCELLED_BY_CLIENT" | "CANCELLED_BY_ADMIN";
  reason?: string | null;
}) {
  try {
    const booking = await db.booking.findUnique({
      where: { id: bookingId },
      select: {
        id: true,
        topic: true,
        cancelReason: true,
        slot: { select: { kind: true, startAt: true, endAt: true, locationNote: true } },
        client: { select: { name: true, email: true } },
      },
    });
    if (!booking) return;

    const base = baseSiteUrl();
    const clientUrl = `${base}/akun/booking`;
    const adminUrl = `${base}/admin/booking`;
    const inbox = adminInboxEmail();

    if (event === "CREATED") {
      const clientMsg = buildBookingNotification({
        type: "CLIENT_CONFIRMED",
        recipientName: booking.client.name,
        clientName: booking.client.name,
        kind: booking.slot.kind,
        startAt: booking.slot.startAt,
        endAt: booking.slot.endAt,
        locationNote: booking.slot.locationNote,
        topic: booking.topic,
        portalUrl: clientUrl,
      });
      await sendMail({ to: booking.client.email, ...clientMsg });

      if (inbox) {
        const adminMsg = buildBookingNotification({
          type: "ADMIN_NEW_BOOKING",
          recipientName: "Tim Rumah Legal",
          clientName: booking.client.name,
          clientEmail: booking.client.email,
          kind: booking.slot.kind,
          startAt: booking.slot.startAt,
          endAt: booking.slot.endAt,
          locationNote: booking.slot.locationNote,
          topic: booking.topic,
          portalUrl: adminUrl,
        });
        await sendMail({ to: inbox, ...adminMsg });
      }
      return;
    }

    if (event === "CANCELLED_BY_ADMIN") {
      const msg = buildBookingNotification({
        type: "CANCELLED_BY_ADMIN",
        recipientName: booking.client.name,
        clientName: booking.client.name,
        kind: booking.slot.kind,
        startAt: booking.slot.startAt,
        endAt: booking.slot.endAt,
        locationNote: booking.slot.locationNote,
        topic: booking.topic,
        reason: reason ?? booking.cancelReason,
        portalUrl: clientUrl,
      });
      await sendMail({ to: booking.client.email, ...msg });
      return;
    }

    if (event === "CANCELLED_BY_CLIENT" && inbox) {
      const msg: { type: BookingEmailType } = { type: "CANCELLED_BY_CLIENT" };
      const built = buildBookingNotification({
        type: msg.type,
        recipientName: "Tim Rumah Legal",
        clientName: booking.client.name,
        clientEmail: booking.client.email,
        kind: booking.slot.kind,
        startAt: booking.slot.startAt,
        endAt: booking.slot.endAt,
        locationNote: booking.slot.locationNote,
        topic: booking.topic,
        reason: reason ?? booking.cancelReason,
        portalUrl: adminUrl,
      });
      await sendMail({ to: inbox, ...built });
    }
  } catch (error) {
    console.error("[booking-notify] gagal mengirim notifikasi email booking:", error);
  }
}
