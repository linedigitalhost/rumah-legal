import "server-only";

import { isStaffRole } from "@/lib/roles";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";

// Ringkasan dashboard. Setiap angka dibatasi menurut peran (ARCHITECTURE.md §4);
// data yang tidak boleh dilihat tidak di-query sama sekali.

const ACTIVE_ORDER = ["SUBMITTED", "VERIFYING", "NEEDS_REVISION", "IN_PROGRESS"] as const;

export type DashboardStat = { label: string; value: number };

export async function getDashboard() {
  const actor = await requireRole();
  if (!isStaffRole(actor.role)) throw new Error("Tidak berhak mengakses dashboard.");

  const manages = actor.role === "ADMIN" || actor.role === "SUPER_ADMIN";
  const seesAll = manages || actor.role === "DIRECTOR";
  const orderScope = seesAll ? {} : { assigneeId: actor.id };

  const queries: [string, Promise<number>][] = [
    ["Lead baru", db.lead.count({ where: { status: "NEW" } })],
    [
      seesAll ? "Order aktif" : "Order aktif Anda",
      db.order.count({ where: { ...orderScope, status: { in: [...ACTIVE_ORDER] } } }),
    ],
  ];
  if (seesAll) queries.push(["Klien terdaftar", db.user.count({ where: { role: "CLIENT" } })]);
  if (manages) {
    queries.push(["Paket layanan aktif", db.servicePackage.count({ where: { isActive: true } })]);
  }

  const [values, recentLeads] = await Promise.all([
    Promise.all(queries.map(([, query]) => query)),
    // Sengaja tanpa telepon/email: ringkasan tidak memerlukan data kontak.
    db.lead.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, serviceInterest: true, status: true, createdAt: true },
    }),
  ]);

  // serviceInterest menyimpan slug kategori/paket → tampilkan namanya.
  const slugs = recentLeads.flatMap((lead) => (lead.serviceInterest ? [lead.serviceInterest] : []));
  const where = { slug: { in: slugs } };
  const select = { slug: true, name: true };
  const names = new Map(
    (
      await Promise.all([
        db.serviceCategory.findMany({ where, select }),
        db.servicePackage.findMany({ where, select }),
      ])
    )
      .flat()
      .map((item) => [item.slug, item.name]),
  );
  const leads = recentLeads.map((lead) => ({
    ...lead,
    serviceInterest: lead.serviceInterest
      ? (names.get(lead.serviceInterest) ?? lead.serviceInterest)
      : null,
  }));

  const stats: DashboardStat[] = queries.map(([label], i) => ({ label, value: values[i]! }));
  return { stats, recentLeads: leads };
}
