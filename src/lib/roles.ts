// Peran pengguna (cermin enum Role di Prisma; aman dipakai client & server).
export type AppRole = "CLIENT" | "STAFF" | "ADMIN" | "DIRECTOR" | "SUPER_ADMIN";

/** Peran yang boleh masuk area /admin (ARCHITECTURE.md, matriks peran). */
export const STAFF_ROLES: readonly AppRole[] = ["STAFF", "ADMIN", "DIRECTOR", "SUPER_ADMIN"];

export const roleLabels: Record<AppRole, string> = {
  CLIENT: "Klien",
  STAFF: "Staf",
  ADMIN: "Admin",
  DIRECTOR: "Direktur",
  SUPER_ADMIN: "Super Admin",
};

export function isStaffRole(role: string): boolean {
  return (STAFF_ROLES as readonly string[]).includes(role);
}

/** Hanya terima tujuan redirect internal ("/..."), cegah open redirect. */
export function safeNextPath(value: unknown, fallback: string): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  if (value.startsWith("//") || /[\\\u0000-\u001f]/.test(value)) return fallback;
  return value;
}
