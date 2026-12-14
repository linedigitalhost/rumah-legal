"use server";

import { headers } from "next/headers";

import { type LeadField, leadSchema } from "@/lib/validation/lead";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { createLead } from "@/server/services/lead.service";

export type ContactFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Partial<Record<LeadField, string>>;
  /** Nilai yang dikirim, untuk mengisi ulang form bila ada kesalahan. */
  values?: Partial<Record<LeadField, string>>;
};

const FIELDS: LeadField[] = ["name", "phone", "email", "serviceInterest", "message", "consent"];
const RATE = { limit: 5, windowMs: 15 * 60_000 };

export async function submitContact(
  _prev: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  // Honeypot: kolom tersembunyi yang hanya diisi bot. Pura-pura berhasil, tidak disimpan.
  if (String(formData.get("website") ?? "") !== "") return { status: "success" };

  const values = Object.fromEntries(
    FIELDS.map((f) => [f, String(formData.get(f) ?? "")]),
  ) as Record<LeadField, string>;

  const ip = clientIp(await headers());
  if (!rateLimit(`lead:${ip}`, RATE.limit, RATE.windowMs)) {
    return {
      status: "error",
      message:
        "Terlalu banyak pengiriman. Silakan coba lagi dalam 15 menit atau hubungi kami lewat telepon/WhatsApp.",
      values,
    };
  }

  const parsed = leadSchema.safeParse(values);
  if (!parsed.success) {
    const errors: ContactFormState["errors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as LeadField;
      errors[field] ??= issue.message;
    }
    return { status: "error", message: "Periksa kembali isian yang ditandai.", errors, values };
  }

  try {
    await createLead(parsed.data);
  } catch (error) {
    console.error("[lead] gagal menyimpan:", error);
    return {
      status: "error",
      message:
        "Pesan belum terkirim karena gangguan di sisi kami. Silakan coba lagi atau hubungi kami lewat telepon/WhatsApp.",
      values,
    };
  }
  return { status: "success" };
}
