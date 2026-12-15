// Label Bahasa Indonesia untuk nilai enum (ADR 0005).
import type {
  BookingKind,
  BookingStatus,
  InvoiceStatus,
  OrderStatus,
  PaymentMethod,
  PropertyListingType,
  PropertyStatus,
  PropertyType,
} from "@/generated/prisma/client";

export const orderStatusLabels: Record<OrderStatus, string> = {
  DRAFT: "Draf",
  SUBMITTED: "Diajukan",
  VERIFYING: "Verifikasi",
  NEEDS_REVISION: "Perlu Perbaikan",
  IN_PROGRESS: "Diproses",
  COMPLETED: "Selesai",
  REJECTED: "Ditolak",
  CANCELLED: "Dibatalkan",
};

export const orderStatusBadgeClasses: Record<OrderStatus, string> = {
  DRAFT: "bg-sand text-charcoal",
  SUBMITTED: "bg-navy-100 text-navy-800",
  VERIFYING: "bg-navy-50 text-navy-700",
  NEEDS_REVISION: "bg-warning-soft text-warning-text",
  IN_PROGRESS: "bg-gold-100 text-gold-800",
  COMPLETED: "bg-success-soft text-success-text",
  REJECTED: "bg-danger-soft text-danger",
  CANCELLED: "bg-sand text-slate",
};

export const propertyListingTypeLabels: Record<PropertyListingType, string> = {
  SALE: "Dijual",
  RENT: "Disewakan",
};

export const propertyTypeLabels: Record<PropertyType, string> = {
  HOUSE: "Rumah",
  LAND: "Tanah",
  SHOP_HOUSE: "Ruko",
  APARTMENT: "Apartemen",
  WAREHOUSE: "Gudang",
  OFFICE: "Kantor",
  OTHER: "Lainnya",
};

export const propertyStatusLabels: Record<PropertyStatus, string> = {
  AVAILABLE: "Tersedia",
  RESERVED: "Dipesan",
  SOLD: "Terjual",
  RENTED: "Tersewa",
};

export const propertyStatusBadgeClasses: Record<PropertyStatus, string> = {
  AVAILABLE: "bg-success-soft text-success-text",
  RESERVED: "bg-warning-soft text-warning-text",
  SOLD: "bg-navy-100 text-navy-800",
  RENTED: "bg-navy-100 text-navy-800",
};

export const invoiceStatusLabels: Record<InvoiceStatus, string> = {
  DRAFT: "Draf",
  ISSUED: "Terbit",
  PAID: "Lunas",
  VOID: "Dibatalkan",
};

export const invoiceStatusBadgeClasses: Record<InvoiceStatus, string> = {
  DRAFT: "bg-sand text-charcoal",
  ISSUED: "bg-warning-soft text-warning-text",
  PAID: "bg-success-soft text-success-text",
  VOID: "bg-danger-soft text-danger",
};

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  BANK_TRANSFER: "Transfer Bank",
  PAYMENT_GATEWAY: "Payment Gateway",
  CASH: "Tunai",
};

export const bookingKindLabels: Record<BookingKind, string> = {
  CONSULTATION: "Konsultasi",
  PROPERTY_SURVEY: "Survei Properti",
};

export const bookingStatusLabels: Record<BookingStatus, string> = {
  CONFIRMED: "Terkonfirmasi",
  CANCELLED: "Dibatalkan",
};

export const bookingStatusBadgeClasses: Record<BookingStatus, string> = {
  CONFIRMED: "bg-success-soft text-success-text",
  CANCELLED: "bg-danger-soft text-danger",
};
