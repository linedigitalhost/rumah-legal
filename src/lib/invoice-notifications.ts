import { formatRupiah } from "@/lib/money";
import { company } from "@/lib/site";
import type { BankAccountItem } from "@/lib/validation/payment";

export type InvoiceEmailType = "ISSUED" | "PAID" | "PROOF_REJECTED";

export type InvoiceEmailInput = {
  type: InvoiceEmailType;
  invoiceNumber: string;
  orderCode: string;
  packageName: string;
  amount: number;
  clientName: string;
  dueDate?: Date | null;
  reason?: string | null;
  bankAccounts?: BankAccountItem[];
  siteUrl?: string;
};

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildInvoiceNotification(input: InvoiceEmailInput): {
  subject: string;
  text: string;
  html: string;
} {
  const baseUrl = (
    input.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
  const orderUrl = `${baseUrl}/akun/order/${encodeURIComponent(input.orderCode)}`;
  const formattedAmount = formatRupiah(input.amount);
  const dueText = input.dueDate ? `${dateFormat.format(input.dueDate)} WITA` : "—";

  let subject: string;
  let headline: string;
  let intro: string;
  let ctaLabel: string;

  switch (input.type) {
    case "ISSUED":
      subject = `[${input.invoiceNumber}] Tagihan Order ${input.orderCode} Telah Terbit`;
      headline = "Invoice Tagihan Telah Diterbitkan";
      intro = `Tagihan untuk layanan ${input.packageName} telah kami terbitkan. Silakan lakukan pembayaran sebelum ${dueText} lalu unggah bukti transfer di portal akun Anda.`;
      ctaLabel = "Lihat Tagihan & Bayar";
      break;
    case "PAID":
      subject = `[${input.invoiceNumber}] Pembayaran Lunas — Order ${input.orderCode}`;
      headline = "Pembayaran Telah Diterima (Lunas)";
      intro = `Terima kasih. Pembayaran untuk tagihan layanan ${input.packageName} telah kami verifikasi dan berstatus Lunas. Kwitansi resmi dalam format PDF kini dapat diunduh melalui portal akun Anda.`;
      ctaLabel = "Unduh Kwitansi PDF";
      break;
    case "PROOF_REJECTED":
      subject = `[${input.invoiceNumber}] Bukti Pembayaran Perlu Diunggah Ulang`;
      headline = "Verifikasi Bukti Pembayaran Ditolak";
      intro = `Mohon maaf, bukti pembayaran yang Anda unggah untuk layanan ${input.packageName} belum dapat kami verifikasi sesuai catatan di bawah ini. Silakan unggah ulang bukti pembayaran yang sesuai melalui portal akun.`;
      ctaLabel = "Unggah Ulang Bukti Transfer";
      break;
  }

  const activeBanks = (input.bankAccounts ?? []).filter((b) => b.isActive);
  const bankText =
    input.type === "ISSUED"
      ? activeBanks.length > 0
        ? [
            "",
            "Rekening Bank Tujuan Transfer:",
            ...activeBanks.map(
              (b) =>
                `- ${b.bankName} ${b.accountNumber} a.n. ${b.accountHolder}${b.branch ? ` (${b.branch})` : ""}`,
            ),
          ]
        : [
            "",
            "Untuk nomor rekening transfer resmi, silakan buka detail order di portal atau hubungi tim kami.",
          ]
      : [];

  const textLines = [
    `Yth. ${input.clientName},`,
    "",
    intro,
    "",
    `Nomor Invoice : ${input.invoiceNumber}`,
    `Kode Order    : ${input.orderCode}`,
    `Layanan       : ${input.packageName}`,
    `Total Tagihan : ${formattedAmount} (Tanpa PPN)`,
    ...(input.type === "ISSUED" ? [`Jatuh Tempo   : ${dueText}`] : []),
    ...(input.type === "PROOF_REJECTED" && input.reason
      ? ["", `Alasan        : ${input.reason}`]
      : []),
    ...bankText,
    "",
    `${ctaLabel}: ${orderUrl}`,
    "",
    `Hormat kami,`,
    company.name,
  ];

  const safeClient = escapeHtml(input.clientName);
  const safeIntro = escapeHtml(intro);
  const safeNumber = escapeHtml(input.invoiceNumber);
  const safeCode = escapeHtml(input.orderCode);
  const safePkg = escapeHtml(input.packageName);
  const safeAmount = escapeHtml(formattedAmount);
  const safeDue = escapeHtml(dueText);
  const safeUrl = escapeHtml(orderUrl);
  const safeReason = input.reason ? escapeHtml(input.reason) : "";

  const bankHtml =
    input.type === "ISSUED"
      ? activeBanks.length > 0
        ? `<div style="margin:16px 0;padding:14px 16px;background:#F8F5EF;border:1px solid #E5DFD3;border-radius:6px">
            <p style="margin:0 0 8px;font-weight:600;color:#0B1F3A;font-size:13px">Rekening Tujuan Transfer Resmi:</p>
            <ul style="margin:0;padding-left:18px;font-size:13px;color:#1F2328">
              ${activeBanks
                .map(
                  (b) =>
                    `<li style="margin:4px 0"><strong>${escapeHtml(b.bankName)}</strong> — ${escapeHtml(b.accountNumber)} a.n. ${escapeHtml(b.accountHolder)}${b.branch ? ` (${escapeHtml(b.branch)})` : ""}</li>`,
                )
                .join("")}
            </ul>
          </div>`
        : `<p style="margin:14px 0;font-size:13px;color:#5B6573">Nomor rekening resmi dapat ditanyakan langsung kepada tim kami sebelum melakukan transfer.</p>`
      : "";

  const reasonHtml =
    input.type === "PROOF_REJECTED" && safeReason
      ? `<div style="margin:16px 0;padding:14px 16px;background:#FDF2F2;border-left:3px solid #9B2C2C;border-radius:4px">
          <p style="margin:0 0 4px;font-weight:600;color:#9B2C2C;font-size:13px">Alasan Penolakan:</p>
          <p style="margin:0;color:#1F2328;font-size:13px">${safeReason}</p>
        </div>`
      : "";

  const html = `<!doctype html>
<html lang="id">
  <body style="margin:0;padding:24px;background:#F8F5EF;font-family:Arial,Helvetica,sans-serif;color:#1F2328">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #E5DFD3;border-radius:8px;overflow:hidden">
      <tr>
        <td style="padding:20px 24px;background:#0B1F3A;color:#F8F5EF;border-bottom:2px solid #B8975A">
          <strong style="font-size:16px;letter-spacing:0.4px">${escapeHtml(company.name)}</strong>
        </td>
      </tr>
      <tr>
        <td style="padding:24px">
          <h1 style="margin:0 0 12px;font-size:20px;color:#0B1F3A">${escapeHtml(headline)}</h1>
          <p style="margin:0 0 16px;font-size:14px;line-height:1.6">Yth. <strong>${safeClient}</strong>,</p>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.6">${safeIntro}</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:13px;border-top:1px solid #E5DFD3">
            <tr><td style="padding:8px 0;color:#5B6573;width:140px">Nomor Invoice</td><td style="padding:8px 0;font-weight:600;color:#0B1F3A">${safeNumber}</td></tr>
            <tr><td style="padding:8px 0;color:#5B6573;border-top:1px solid #F1ECE2">Kode Order</td><td style="padding:8px 0;font-weight:600;color:#0B1F3A;border-top:1px solid #F1ECE2">${safeCode}</td></tr>
            <tr><td style="padding:8px 0;color:#5B6573;border-top:1px solid #F1ECE2">Layanan</td><td style="padding:8px 0;border-top:1px solid #F1ECE2">${safePkg}</td></tr>
            <tr><td style="padding:8px 0;color:#5B6573;border-top:1px solid #F1ECE2">Total Tagihan</td><td style="padding:8px 0;font-weight:600;color:#86672F;border-top:1px solid #F1ECE2">${safeAmount} (Tanpa PPN)</td></tr>
            ${input.type === "ISSUED" ? `<tr><td style="padding:8px 0;color:#5B6573;border-top:1px solid #F1ECE2">Jatuh Tempo</td><td style="padding:8px 0;border-top:1px solid #F1ECE2">${safeDue}</td></tr>` : ""}
          </table>
          ${reasonHtml}
          ${bankHtml}
          <p style="margin:22px 0 8px">
            <a href="${safeUrl}" style="display:inline-block;padding:11px 20px;background:#0B1F3A;color:#F8F5EF;text-decoration:none;border-radius:6px;font-size:14px;font-weight:600">${escapeHtml(ctaLabel)}</a>
          </p>
          <p style="margin:20px 0 0;font-size:12px;color:#5B6573">${escapeHtml(company.name)} · Banjarmasin</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text: textLines.join("\n"), html };
}

export function buildAdminProofUploadedNotification(input: {
  orderId: string;
  orderCode: string;
  invoiceNumber: string;
  amount: number;
  siteUrl?: string;
}) {
  const baseUrl = (
    input.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
  const adminUrl = `${baseUrl}/admin/order/${encodeURIComponent(input.orderId)}`;
  return {
    subject: `[Pembayaran] Bukti transfer diunggah untuk ${input.invoiceNumber}`,
    text: [
      `Klien mengunggah bukti transfer manual untuk tagihan ${input.invoiceNumber} (Order ${input.orderCode}).`,
      `Nominal tagihan: ${formatRupiah(input.amount)}`,
      "",
      `Periksa dan verifikasi di dashboard admin: ${adminUrl}`,
    ].join("\n"),
  };
}
