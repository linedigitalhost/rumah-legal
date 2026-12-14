import type { OrderStatus } from "@/generated/prisma/client";
import { orderStatusLabels } from "@/lib/labels";
import { company } from "@/lib/site";

export type OrderNotificationInput = {
  code: string;
  packageName: string;
  clientName: string;
  to: OrderStatus;
  note?: string | null;
  siteUrl?: string;
};

export type RenderedOrderNotification = {
  subject: string;
  text: string;
  html: string;
  /** Ringkasan singkat Bahasa Indonesia untuk saluran pesan singkat (mis. WhatsApp). */
  shortText: string;
};

const STATUS_BODY: Record<OrderStatus, { headline: string; intro: string; ctaLabel: string }> = {
  DRAFT: {
    headline: "Draf order tersimpan",
    intro:
      "Draf pengajuan order Anda tersimpan dan dapat dilanjutkan kapan saja melalui portal akun.",
    ctaLabel: "Lanjutkan Draf Order",
  },
  SUBMITTED: {
    headline: "Pengajuan order diterima",
    intro:
      "Terima kasih. Pengajuan order Anda telah kami terima dan masuk antrean pemeriksaan tim kami.",
    ctaLabel: "Pantau Progres Order",
  },
  VERIFYING: {
    headline: "Berkas sedang diverifikasi",
    intro:
      "Tim kami sedang memeriksa kelengkapan data formulir serta kejelasan dokumen persyaratan Anda.",
    ctaLabel: "Lihat Detail Order",
  },
  NEEDS_REVISION: {
    headline: "Perbaikan data atau dokumen diperlukan",
    intro:
      "Mohon perbarui data atau unggah ulang dokumen yang diperlukan melalui portal akun agar proses dapat dilanjutkan.",
    ctaLabel: "Perbaiki Order Sekarang",
  },
  IN_PROGRESS: {
    headline: "Order sedang diproses",
    intro:
      "Berkas Anda telah lengkap. Saat ini layanan sedang diproses sesuai tahapan yang disepakati.",
    ctaLabel: "Pantau Progres Order",
  },
  COMPLETED: {
    headline: "Order selesai — dokumen hasil tersedia",
    intro:
      "Pengerjaan layanan Anda telah selesai. Silakan masuk ke portal akun untuk mengunduh dokumen hasil.",
    ctaLabel: "Unduh Dokumen Hasil",
  },
  REJECTED: {
    headline: "Pemberitahuan penolakan order",
    intro:
      "Mohon maaf, pengajuan order Anda belum dapat kami proses lebih lanjut sesuai catatan di bawah ini.",
    ctaLabel: "Lihat Rincian Status",
  },
  CANCELLED: {
    headline: "Order dibatalkan",
    intro: "Sesuai permintaan atau konfirmasi sebelumnya, order berikut telah dibatalkan.",
    ctaLabel: "Lihat Riwayat Order",
  },
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeSiteUrl(siteUrl?: string): string {
  const base = (siteUrl || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").trim();
  return base.replace(/\/+$/, "");
}

/**
 * Menghasilkan subjek, isi teks polos, HTML aman (escaped), dan teks notifikasi singkat
 * Bahasa Indonesia formal untuk perubahan status order klien.
 */
export function buildOrderStatusNotification(
  input: OrderNotificationInput,
): RenderedOrderNotification {
  const baseUrl = normalizeSiteUrl(input.siteUrl);
  const orderUrl = `${baseUrl}/akun/order/${encodeURIComponent(input.code)}`;
  const statusLabel = orderStatusLabels[input.to];
  const copy = STATUS_BODY[input.to];
  const cleanNote = input.note?.trim() || null;

  const subject = `[${input.code}] ${copy.headline} — ${company.shortName}`;

  const textLines = [
    `Yth. ${input.clientName},`,
    "",
    copy.intro,
    "",
    `Kode Order : ${input.code}`,
    `Layanan    : ${input.packageName}`,
    `Status     : ${statusLabel}`,
    ...(cleanNote ? ["", `Catatan tim: ${cleanNote}`] : []),
    "",
    `${copy.ctaLabel}: ${orderUrl}`,
    "",
    `Hormat kami,`,
    company.name,
    company.address.city,
  ];
  const text = textLines.join("\n");

  const shortText = cleanNote
    ? `[${company.shortName}] Order ${input.code} (${input.packageName}) berstatus ${statusLabel}. Catatan: ${cleanNote}. Cek detail: ${orderUrl}`
    : `[${company.shortName}] Order ${input.code} (${input.packageName}) kini berstatus ${statusLabel}. Cek detail: ${orderUrl}`;

  const noteHtml = cleanNote
    ? `<div style="margin:16px 0;padding:12px 14px;border-left:3px solid #B8975A;background:#F8F5EF;color:#1F2328;"><strong>Catatan tim:</strong><br/>${escapeHtml(cleanNote).replaceAll("\n", "<br/>")}</div>`
    : "";

  const html = [
    `<div style="font-family:Inter,Arial,sans-serif;background:#F8F5EF;padding:24px;color:#1F2328;">`,
    `  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2DCD0;border-radius:8px;overflow:hidden;">`,
    `    <div style="background:#0B1F3A;padding:18px 24px;border-bottom:2px solid #B8975A;">`,
    `      <p style="margin:0;color:#F8F5EF;font-size:16px;font-weight:600;">${escapeHtml(company.name)}</p>`,
    `      <p style="margin:4px 0 0;color:#D9C49A;font-size:12px;">${escapeHtml(company.tagline)}</p>`,
    `    </div>`,
    `    <div style="padding:24px;font-size:14px;line-height:1.6;">`,
    `      <p style="margin:0 0 12px;">Yth. <strong>${escapeHtml(input.clientName)}</strong>,</p>`,
    `      <h1 style="margin:0 0 10px;font-size:18px;color:#0B1F3A;">${escapeHtml(copy.headline)}</h1>`,
    `      <p style="margin:0 0 16px;">${escapeHtml(copy.intro)}</p>`,
    `      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">`,
    `        <tr><td style="padding:6px 0;color:#5B6573;width:120px;">Kode Order</td><td style="padding:6px 0;font-weight:600;">${escapeHtml(input.code)}</td></tr>`,
    `        <tr><td style="padding:6px 0;color:#5B6573;">Layanan</td><td style="padding:6px 0;">${escapeHtml(input.packageName)}</td></tr>`,
    `        <tr><td style="padding:6px 0;color:#5B6573;">Status</td><td style="padding:6px 0;font-weight:600;color:#0B1F3A;">${escapeHtml(statusLabel)}</td></tr>`,
    `      </table>`,
    noteHtml,
    `      <p style="margin:20px 0 0;">`,
    `        <a href="${escapeHtml(orderUrl)}" style="display:inline-block;background:#0B1F3A;color:#F8F5EF;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:600;font-size:13px;">${escapeHtml(copy.ctaLabel)}</a>`,
    `      </p>`,
    `    </div>`,
    `    <div style="padding:14px 24px;background:#F8F5EF;border-top:1px solid #E2DCD0;font-size:12px;color:#5B6573;">`,
    `      ${escapeHtml(company.name)} · ${escapeHtml(company.address.city)}`,
    `    </div>`,
    `  </div>`,
    `</div>`,
  ].join("\n");

  return { subject, text, html, shortText };
}

/** Notifikasi internal tim saat order baru diajukan (tanpa data formulir atau PII klien). */
export function buildAdminOrderSubmittedNotification(input: {
  orderId: string;
  code: string;
  packageName: string;
  siteUrl?: string;
}): { subject: string; text: string } {
  const baseUrl = normalizeSiteUrl(input.siteUrl);
  const adminUrl = `${baseUrl}/admin/order/${encodeURIComponent(input.orderId)}`;
  return {
    subject: `[${input.code}] Pengajuan order baru (${input.packageName})`,
    text: [
      "Order layanan baru telah diajukan melalui portal klien.",
      "",
      `Kode Order : ${input.code}`,
      `Layanan    : ${input.packageName}`,
      "",
      `Kelola di dashboard admin: ${adminUrl}`,
    ].join("\n"),
  };
}
