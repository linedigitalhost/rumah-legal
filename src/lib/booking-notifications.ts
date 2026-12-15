import { bookingKindLabels } from "@/lib/labels";
import { company } from "@/lib/site";
import { formatWitaSlotRange } from "@/lib/validation/booking";

export type BookingEmailType =
  "CLIENT_CONFIRMED" | "ADMIN_NEW_BOOKING" | "CANCELLED_BY_CLIENT" | "CANCELLED_BY_ADMIN";

export function buildBookingNotification({
  type,
  recipientName,
  clientName,
  clientEmail,
  kind,
  startAt,
  endAt,
  locationNote,
  topic,
  reason,
  portalUrl,
}: {
  type: BookingEmailType;
  recipientName: string;
  clientName: string;
  clientEmail?: string | null;
  kind: "CONSULTATION" | "PROPERTY_SURVEY";
  startAt: Date;
  endAt: Date;
  locationNote: string | null;
  topic: string;
  reason?: string | null;
  portalUrl: string;
}): { subject: string; text: string; html: string } {
  const kindLabel = bookingKindLabels[kind];
  const scheduleText = formatWitaSlotRange(startAt, endAt);
  const locText = locationNote ?? "Ditentukan bersama tim Rumah Legal";

  let subject = "";
  let lead = "";
  let actionLabel = "Lihat Jadwal Booking";

  switch (type) {
    case "CLIENT_CONFIRMED":
      subject = `Konfirmasi Booking ${kindLabel} — ${scheduleText}`;
      lead = `Jadwal ${kindLabel.toLowerCase()} Anda dengan ${company.name} telah kami konfirmasi.`;
      break;
    case "ADMIN_NEW_BOOKING":
      subject = `[Booking Baru] ${kindLabel} · ${clientName} (${scheduleText})`;
      lead = `Klien ${clientName}${clientEmail ? ` (${clientEmail})` : ""} baru saja memesan jadwal ${kindLabel.toLowerCase()}.`;
      actionLabel = "Kelola Jadwal Booking";
      break;
    case "CANCELLED_BY_CLIENT":
      subject = `[Booking Dibatalkan Klien] ${kindLabel} · ${clientName}`;
      lead = `Klien ${clientName} membatalkan pemesanan jadwal ${kindLabel.toLowerCase()}. Slot kembali terbuka untuk dipesan klien lain.`;
      actionLabel = "Buka Jadwal Booking";
      break;
    case "CANCELLED_BY_ADMIN":
      subject = `Pembatalan Jadwal ${kindLabel} — ${scheduleText}`;
      lead = `Mohon maaf, jadwal ${kindLabel.toLowerCase()} Anda dibatalkan oleh tim admin. Anda dapat memilih slot waktu lain yang tersedia melalui portal akun.`;
      break;
  }

  const lines = [
    `Yth. ${recipientName},`,
    "",
    lead,
    "",
    `Jenis         : ${kindLabel}`,
    `Waktu         : ${scheduleText}`,
    `Lokasi / Mode : ${locText}`,
    `Topik         : ${topic}`,
    ...(reason ? [`Alasan        : ${reason}`] : []),
    "",
    `${actionLabel}: ${portalUrl}`,
    "",
    "Hormat kami,",
    company.name,
  ];

  const html = `<!doctype html>
<html lang="id">
  <body style="margin:0;padding:24px;background:#F8F5EF;font-family:'Inter',Arial,sans-serif;color:#1F2328;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#FFFFFF;border:1px solid #E5DFD3;border-radius:8px;">
      <tr>
        <td style="padding:22px 26px;background:#0B1F3A;color:#F8F5EF;border-radius:8px 8px 0 0;">
          <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#D9C49A;">${esc(company.name)}</div>
          <h1 style="margin:6px 0 0;font-size:19px;font-weight:600;color:#FFFFFF;">${esc(subject)}</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 26px;font-size:14px;line-height:1.6;">
          <p style="margin:0 0 12px;">Yth. <strong>${esc(recipientName)}</strong>,</p>
          <p style="margin:0 0 16px;">${esc(lead)}</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8F5EF;border-radius:6px;padding:14px 16px;margin-bottom:18px;font-size:13px;">
            <tr><td style="padding:4px 0;color:#5B6573;width:130px;">Jenis</td><td style="padding:4px 0;font-weight:600;">${esc(kindLabel)}</td></tr>
            <tr><td style="padding:4px 0;color:#5B6573;">Waktu</td><td style="padding:4px 0;font-weight:600;">${esc(scheduleText)}</td></tr>
            <tr><td style="padding:4px 0;color:#5B6573;">Lokasi / Mode</td><td style="padding:4px 0;">${esc(locText)}</td></tr>
            <tr><td style="padding:4px 0;color:#5B6573;">Topik</td><td style="padding:4px 0;">${esc(topic)}</td></tr>
            ${reason ? `<tr><td style="padding:4px 0;color:#5B6573;">Alasan</td><td style="padding:4px 0;">${esc(reason)}</td></tr>` : ""}
          </table>
          <p style="margin:0 0 20px;">
            <a href="${esc(portalUrl)}" style="display:inline-block;padding:11px 20px;background:#0B1F3A;color:#FFFFFF;text-decoration:none;border-radius:6px;font-weight:600;font-size:14px;">${esc(actionLabel)}</a>
          </p>
          <p style="margin:0;color:#5B6573;font-size:12px;">Email otomatis dari sistem ${esc(company.name)}.</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text: lines.join("\n"), html };
}

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
