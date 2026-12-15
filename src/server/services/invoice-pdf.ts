import "server-only";

import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";

import { invoiceStatusLabels, paymentMethodLabels } from "@/lib/labels";
import { formatRupiah } from "@/lib/money";
import { company, contact } from "@/lib/site";
import type { DownloadableInvoice } from "@/server/services/invoice.service";

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

// Helvetica bawaan PDF hanya mendukung WinAnsi (Latin-1 + tanda baca umum).
function pdfSafe(text: string): string {
  return text
    .replaceAll("\u00a0", " ")
    .replaceAll("\u2013", "-")
    .replaceAll("\u2014", "-")
    .replace(/[^\x20-\x7e\u00a1-\u00ff]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapLines(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = pdfSafe(text).split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawTextBlock(
  page: PDFPage,
  text: string,
  opts: {
    x: number;
    y: number;
    font: PDFFont;
    size: number;
    maxWidth: number;
    lineHeight?: number;
    color?: ReturnType<typeof rgb>;
  },
): number {
  const lines = wrapLines(text, opts.font, opts.size, opts.maxWidth);
  const step = opts.lineHeight ?? opts.size + 4;
  let y = opts.y;
  for (const line of lines) {
    page.drawText(line, {
      x: opts.x,
      y,
      size: opts.size,
      font: opts.font,
      color: opts.color ?? rgb(0.12, 0.14, 0.16),
    });
    y -= step;
  }
  return y;
}

export async function generateInvoicePdf(invoice: DownloadableInvoice): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const navy = rgb(11 / 255, 31 / 255, 58 / 255);
  const gold = rgb(134 / 255, 103 / 255, 47 / 255);
  const slate = rgb(91 / 255, 101 / 255, 115 / 255);
  const lineColor = rgb(225 / 255, 220 / 255, 210 / 255);

  const margin = 48;
  const contentWidth = page.getWidth() - margin * 2;
  let y = page.getHeight() - 56;

  // Header perusahaan (hanya dari src/lib/site.ts, tanpa mengarang NIB/NPWP)
  page.drawText(pdfSafe(company.name.toUpperCase()), {
    x: margin,
    y,
    size: 16,
    font: fontBold,
    color: navy,
  });

  const docTitle =
    invoice.status === "PAID"
      ? "KWITANSI PEMBAYARAN"
      : invoice.status === "VOID"
        ? "INVOICE (DIBATALKAN)"
        : "INVOICE TAGIHAN";

  const titleWidth = fontBold.widthOfTextAtSize(docTitle, 14);
  page.drawText(docTitle, {
    x: page.getWidth() - margin - titleWidth,
    y,
    size: 14,
    font: fontBold,
    color: gold,
  });

  y -= 18;
  const addr = `${company.address.street}, ${company.address.district}, ${company.address.city}, ${company.address.province}`;
  y = drawTextBlock(page, addr, {
    x: margin,
    y,
    font: fontRegular,
    size: 9,
    maxWidth: 330,
    lineHeight: 13,
    color: slate,
  });

  const legalLine = company.legal.nib
    ? `SK AHU: ${company.legal.skAhu} | NIB: ${company.legal.nib}`
    : `SK Kementerian Hukum: ${company.legal.skAhu}`;
  page.drawText(pdfSafe(legalLine), {
    x: margin,
    y,
    size: 8.5,
    font: fontRegular,
    color: slate,
  });

  if (contact.email || contact.phone) {
    y -= 12;
    const contactParts = [contact.phone, contact.email].filter(Boolean).join(" | ");
    page.drawText(pdfSafe(contactParts), {
      x: margin,
      y,
      size: 8.5,
      font: fontRegular,
      color: slate,
    });
  }

  y -= 18;
  page.drawLine({
    start: { x: margin, y },
    end: { x: page.getWidth() - margin, y },
    thickness: 1.5,
    color: gold,
  });

  // Metadata invoice & penerima
  y -= 26;
  const leftMetaY = y;
  page.drawText("DITAGIHKAN KEPADA", { x: margin, y, size: 8.5, font: fontBold, color: gold });
  y -= 15;
  page.drawText(pdfSafe(invoice.order.client.name), {
    x: margin,
    y,
    size: 11,
    font: fontBold,
    color: navy,
  });
  y -= 14;
  page.drawText(pdfSafe(invoice.order.client.email), {
    x: margin,
    y,
    size: 9.5,
    font: fontRegular,
    color: slate,
  });

  const rightX = 340;
  let rightY = leftMetaY;
  const metaRows: [string, string][] = [
    ["Nomor Invoice", invoice.number],
    ["Kode Order", invoice.order.code],
    ["Status", invoiceStatusLabels[invoice.status]],
    [
      "Tanggal Terbit",
      invoice.issuedAt ? dateFormat.format(invoice.issuedAt) : "Belum diterbitkan (Draf)",
    ],
    ["Jatuh Tempo", invoice.dueDate ? dateFormat.format(invoice.dueDate) : "-"],
  ];
  if (invoice.paidAt) {
    metaRows.push(["Tanggal Lunas", dateFormat.format(invoice.paidAt)]);
  }
  if (invoice.method) {
    metaRows.push(["Metode Bayar", paymentMethodLabels[invoice.method]]);
  }

  for (const [label, val] of metaRows) {
    page.drawText(pdfSafe(label), {
      x: rightX,
      y: rightY,
      size: 9,
      font: fontRegular,
      color: slate,
    });
    const safeVal = pdfSafe(val);
    const valW = fontBold.widthOfTextAtSize(safeVal, 9);
    page.drawText(safeVal, {
      x: page.getWidth() - margin - valW,
      y: rightY,
      size: 9,
      font: fontBold,
      color: navy,
    });
    rightY -= 15;
  }

  y = Math.min(y - 24, rightY - 16);

  // Header tabel rincian
  page.drawRectangle({
    x: margin,
    y: y - 6,
    width: contentWidth,
    height: 24,
    color: rgb(248 / 255, 245 / 255, 239 / 255),
    borderColor: lineColor,
    borderWidth: 1,
  });
  page.drawText("LAYANAN / KETERANGAN", {
    x: margin + 12,
    y: y + 2,
    size: 9,
    font: fontBold,
    color: navy,
  });
  const amountColLabel = "JUMLAH";
  const amountColW = fontBold.widthOfTextAtSize(amountColLabel, 9);
  page.drawText(amountColLabel, {
    x: page.getWidth() - margin - 12 - amountColW,
    y: y + 2,
    size: 9,
    font: fontBold,
    color: navy,
  });

  y -= 28;
  page.drawText(pdfSafe(invoice.order.packageNameSnapshot), {
    x: margin + 12,
    y,
    size: 11,
    font: fontBold,
    color: navy,
  });

  const amountStr = pdfSafe(formatRupiah(invoice.amount));
  const amountW = fontBold.widthOfTextAtSize(amountStr, 11);
  page.drawText(amountStr, {
    x: page.getWidth() - margin - 12 - amountW,
    y,
    size: 11,
    font: fontBold,
    color: navy,
  });

  if (invoice.description) {
    y -= 16;
    y = drawTextBlock(page, invoice.description, {
      x: margin + 12,
      y,
      font: fontRegular,
      size: 9.5,
      maxWidth: contentWidth - 150,
      lineHeight: 14,
      color: slate,
    });
  } else {
    y -= 18;
  }

  y -= 14;
  page.drawLine({
    start: { x: margin, y },
    end: { x: page.getWidth() - margin, y },
    thickness: 1,
    color: lineColor,
  });

  // Total tanpa PPN
  y -= 24;
  page.drawText("Total Tagihan (Tanpa PPN)", {
    x: margin + 12,
    y,
    size: 11,
    font: fontBold,
    color: navy,
  });
  const totalW = fontBold.widthOfTextAtSize(amountStr, 13);
  page.drawText(amountStr, {
    x: page.getWidth() - margin - 12 - totalW,
    y,
    size: 13,
    font: fontBold,
    color: gold,
  });

  // Catatan bawah
  y -= 48;
  page.drawText("Catatan:", { x: margin, y, size: 9, font: fontBold, color: navy });
  y -= 14;
  drawTextBlock(
    page,
    "Dokumen ini diterbitkan secara elektronik oleh PT Rumah Legal Indonesia dan sah sebagai bukti penagihan atau pembayaran layanan tanpa tanda tangan basah.",
    {
      x: margin,
      y,
      font: fontRegular,
      size: 8.5,
      maxWidth: contentWidth,
      lineHeight: 13,
      color: slate,
    },
  );

  doc.setTitle(`${invoice.number} - ${company.name}`);
  doc.setAuthor(company.name);

  return doc.save();
}
