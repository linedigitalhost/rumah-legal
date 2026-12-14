// Alur status order (ARCHITECTURE.md §5). Aturan murni tanpa database, aman dipakai
// server maupun client (mis. untuk menentukan tombol yang ditampilkan).
// Status order hanya diubah lewat orderService.transition().
import type { OrderStatus } from "@/generated/prisma/client";
import type { AppRole } from "@/lib/roles";

export const ORDER_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "VERIFYING",
  "NEEDS_REVISION",
  "IN_PROGRESS",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
] as const satisfies readonly OrderStatus[];

export const NOTE_MAX = 1000;

/** client = klien pemilik; staff = staf yang ditugaskan atau admin; admin = admin saja. */
type Party = "client" | "staff" | "admin";

export type TransitionRule = {
  from: OrderStatus;
  to: OrderStatus;
  by: readonly Party[];
  noteRequired?: boolean;
  /** Semua syarat dokumen wajib harus sudah diunggah. */
  requiresDocuments?: boolean;
  /** Minimal satu dokumen hasil harus sudah diunggah. */
  requiresResult?: boolean;
};

export const TRANSITIONS: readonly TransitionRule[] = [
  { from: "DRAFT", to: "SUBMITTED", by: ["client"], requiresDocuments: true },
  { from: "SUBMITTED", to: "VERIFYING", by: ["staff"] },
  { from: "VERIFYING", to: "NEEDS_REVISION", by: ["staff"], noteRequired: true },
  { from: "NEEDS_REVISION", to: "VERIFYING", by: ["client"], requiresDocuments: true },
  { from: "VERIFYING", to: "IN_PROGRESS", by: ["staff"] },
  { from: "IN_PROGRESS", to: "COMPLETED", by: ["staff"], requiresResult: true },
  { from: "SUBMITTED", to: "REJECTED", by: ["admin"], noteRequired: true },
  { from: "VERIFYING", to: "REJECTED", by: ["admin"], noteRequired: true },
  { from: "DRAFT", to: "CANCELLED", by: ["client", "admin"] },
  { from: "SUBMITTED", to: "CANCELLED", by: ["client", "admin"] },
];

export type OrderActor = { id: string; role: AppRole };
export type OrderParties = { clientId: string; assigneeId: string | null };

function isParty(party: Party, actor: OrderActor, order: OrderParties): boolean {
  const admin = actor.role === "ADMIN" || actor.role === "SUPER_ADMIN";
  if (party === "client") return actor.role === "CLIENT" && order.clientId === actor.id;
  if (party === "admin") return admin;
  return admin || (actor.role === "STAFF" && order.assigneeId === actor.id);
}

export function findTransition(from: OrderStatus, to: OrderStatus): TransitionRule | undefined {
  return TRANSITIONS.find((rule) => rule.from === from && rule.to === to);
}

export function mayPerform(rule: TransitionRule, actor: OrderActor, order: OrderParties): boolean {
  return rule.by.some((party) => isParty(party, actor, order));
}

/** Transisi yang boleh dipilih `actor` untuk order ini (belum memeriksa kelengkapan dokumen). */
export function availableTransitions(
  actor: OrderActor,
  order: OrderParties & { status: OrderStatus },
): TransitionRule[] {
  return TRANSITIONS.filter((rule) => rule.from === order.status && mayPerform(rule, actor, order));
}
