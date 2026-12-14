import {
  Building2,
  ClipboardList,
  FileText,
  Inbox,
  LayoutDashboard,
  type LucideIcon,
  Package,
  Users,
} from "lucide-react";

import { type AppRole, STAFF_ROLES } from "@/lib/roles";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Peran yang boleh melihat menu (ARCHITECTURE.md §4). Halaman tetap memeriksa sendiri. */
  roles: readonly AppRole[];
  /** false = halaman belum dibuat: tampil sebagai "Segera", tanpa tautan. */
  ready: boolean;
};

const MANAGERS: readonly AppRole[] = ["ADMIN", "SUPER_ADMIN"];

export const adminNav: readonly AdminNavItem[] = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard, roles: STAFF_ROLES, ready: true },
  { href: "/admin/order", label: "Order", icon: ClipboardList, roles: STAFF_ROLES, ready: false },
  { href: "/admin/lead", label: "Lead", icon: Inbox, roles: STAFF_ROLES, ready: false },
  { href: "/admin/layanan", label: "Layanan", icon: Package, roles: MANAGERS, ready: false },
  { href: "/admin/konten", label: "Konten", icon: FileText, roles: MANAGERS, ready: false },
  { href: "/admin/properti", label: "Properti", icon: Building2, roles: MANAGERS, ready: false },
  { href: "/admin/pengguna", label: "Pengguna", icon: Users, roles: ["SUPER_ADMIN"], ready: false },
];
