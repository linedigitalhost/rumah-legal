import type { LeadStatus, Role } from "@/generated/prisma/enums";

export const roleBadgeClasses: Record<Role, string> = {
  SUPER_ADMIN: "bg-gold-100 text-gold-800",
  ADMIN: "bg-navy-100 text-navy-800",
  DIRECTOR: "bg-navy-50 text-navy-700",
  STAFF: "bg-navy-50 text-navy-700",
  CLIENT: "bg-sand text-slate",
};

export const leadStatusLabels: Record<LeadStatus, string> = {
  NEW: "Baru",
  CONTACTED: "Sudah dihubungi",
  QUALIFIED: "Prospek",
  CONVERTED: "Menjadi klien",
  LOST: "Tidak lanjut",
};

export const leadStatusBadgeClasses: Record<LeadStatus, string> = {
  NEW: "bg-gold-100 text-gold-800",
  CONTACTED: "bg-navy-50 text-navy-700",
  QUALIFIED: "bg-navy-100 text-navy-800",
  CONVERTED: "bg-success-soft text-success-text",
  LOST: "bg-sand text-slate",
};

export const leadSourceLabels: Record<string, string> = {
  contact_form: "Form kontak",
  whatsapp: "WhatsApp",
  phone: "Telepon",
  walk_in: "Datang ke kantor",
  referral: "Rujukan",
  other: "Lainnya",
};

export function formatLeadSource(source: string): string {
  return leadSourceLabels[source] ?? source;
}

/** Ubah nomor Indonesia tersimpan (08xxx / 628xxx) ke URL wa.me bila valid. */
export function leadWhatsappUrl(phone: string, message?: string): string | null {
  const digits = phone.replace(/[^\d]/g, "");
  const intl = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  if (!/^62\d{8,13}$/.test(intl)) return null;
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${intl}${query}`;
}
