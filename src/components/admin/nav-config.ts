import {
  BarChart3,
  Building2,
  CalendarClock,
  ClipboardList,
  CreditCard,
  FileText,
  History,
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
const AUDITORS: readonly AppRole[] = ["ADMIN", "DIRECTOR", "SUPER_ADMIN"];

export const adminNav: readonly AdminNavItem[] = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard, roles: STAFF_ROLES, ready: true },
  { href: "/admin/order", label: "Order", icon: ClipboardList, roles: STAFF_ROLES, ready: true },
  {
    href: "/admin/pembayaran",
    label: "Pembayaran",
    icon: CreditCard,
    roles: AUDITORS,
    ready: true,
  },
  {
    href: "/admin/booking",
    label: "Booking",
    icon: CalendarClock,
    roles: AUDITORS,
    ready: true,
  },
  { href: "/admin/lead", label: "Lead", icon: Inbox, roles: STAFF_ROLES, ready: true },
  {
    href: "/admin/statistik",
    label: "Statistik",
    icon: BarChart3,
    roles: AUDITORS,
    ready: true,
  },
  { href: "/admin/layanan", label: "Layanan", icon: Package, roles: MANAGERS, ready: true },
  { href: "/admin/konten", label: "Konten", icon: FileText, roles: MANAGERS, ready: true },
  { href: "/admin/properti", label: "Properti", icon: Building2, roles: MANAGERS, ready: true },
  { href: "/admin/pengguna", label: "Pengguna", icon: Users, roles: ["SUPER_ADMIN"], ready: true },
  { href: "/admin/aktivitas", label: "Log Aktivitas", icon: History, roles: AUDITORS, ready: true },
];
