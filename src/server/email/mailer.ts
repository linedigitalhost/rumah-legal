import "server-only";

import { createTransport } from "nodemailer";

// Pengiriman email lewat SMTP (env SMTP_*). Bila SMTP belum diatur, email dilewati dan
// dicatat di log — data tetap tersimpan di database, jadi tidak ada yang hilang.

type Transport = ReturnType<typeof createTransport>;
let transport: Transport | null | undefined;

function getTransport(): Transport | null {
  if (transport !== undefined) return transport;
  const host = process.env.SMTP_HOST;
  if (!host) {
    transport = null;
    return null;
  }
  const port = Number(process.env.SMTP_PORT || 587);
  transport = createTransport({
    host,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? "" }
      : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transport;
}

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
};

/** true bila terkirim; false bila SMTP belum diatur atau gagal (tidak melempar error). */
export async function sendMail(message: MailMessage): Promise<boolean> {
  const t = getTransport();
  if (!t) {
    console.warn(`[email] SMTP belum diatur — email "${message.subject}" tidak dikirim.`);
    return false;
  }
  try {
    await t.sendMail({
      from: process.env.MAIL_FROM || "Rumah Legal Indonesia <no-reply@rumahlegal.com>",
      ...message,
    });
    return true;
  } catch (error) {
    // Objek galat SMTP memuat alamat penerima, jadi hanya kodenya yang dicatat.
    const { code, responseCode } = error as { code?: string; responseCode?: number };
    console.error(
      `[email] gagal mengirim "${message.subject}": ${code ?? "UNKNOWN"} ${responseCode ?? ""}`,
    );
    return false;
  }
}
