import "server-only";

import type { LeadInput } from "@/lib/validation/lead";
import { db } from "@/server/db";
import { sendMail } from "@/server/email/mailer";

// Lead dari form kontak publik. Tidak butuh sesi (publik), tetapi wajib lolos
// validasi zod + rate limit di action sebelum sampai ke sini.

export async function createLead(input: LeadInput) {
  // Hanya simpan minat layanan yang benar-benar ada di katalog.
  let serviceLabel: string | null = null;
  let serviceInterest: string | null = null;
  if (input.serviceInterest) {
    const pkg = await db.servicePackage.findFirst({
      where: { slug: input.serviceInterest, isActive: true },
      select: { slug: true, name: true, category: { select: { name: true } } },
    });
    if (pkg) {
      serviceInterest = pkg.slug;
      serviceLabel = `${pkg.name} (${pkg.category.name})`;
    }
  }

  const lead = await db.lead.create({
    data: {
      name: input.name,
      phone: input.phone,
      email: input.email,
      serviceInterest,
      message: input.message,
      source: "contact_form",
      consentAt: new Date(),
    },
    select: { id: true, createdAt: true },
  });

  await notifyNewLead({ ...input, serviceLabel, createdAt: lead.createdAt });
  return lead;
}

async function notifyNewLead(lead: LeadInput & { serviceLabel: string | null; createdAt: Date }) {
  const to = process.env.LEAD_NOTIFY_EMAIL || process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  if (!to) {
    console.warn("[lead] LEAD_NOTIFY_EMAIL belum diatur — notifikasi lead tidak dikirim.");
    return;
  }
  const when = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Makassar",
  }).format(lead.createdAt);

  // Email teks polos: tidak ada HTML dari input pengguna.
  await sendMail({
    to,
    subject: "Lead baru dari website",
    replyTo: lead.email ?? undefined,
    text: [
      `Lead baru masuk ${when} WITA.`,
      "",
      `Nama     : ${lead.name}`,
      `Telepon  : ${lead.phone}`,
      `Email    : ${lead.email ?? "-"}`,
      `Layanan  : ${lead.serviceLabel ?? "-"}`,
      "",
      "Pesan:",
      lead.message,
      "",
      "Tindak lanjuti dan perbarui statusnya di dashboard admin.",
    ].join("\n"),
  });
}
