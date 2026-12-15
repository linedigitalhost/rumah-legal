import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminBookingManager } from "@/components/admin/booking/admin-booking-manager";
import { requireRole } from "@/server/auth/session";
import {
  BOOKING_MANAGERS,
  BOOKING_VIEWERS,
  listBookingSlotsAdmin,
} from "@/server/services/booking.service";

export const metadata: Metadata = { title: "Jadwal Booking" };

export default function AdminBookingPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate">Memuat jadwal booking…</p>}>
      <AdminBookingContent />
    </Suspense>
  );
}

async function AdminBookingContent() {
  const actor = await requireRole(BOOKING_VIEWERS, "/admin/booking");
  const { slots, defaultDateYmd } = await listBookingSlotsAdmin();
  const canManage = (BOOKING_MANAGERS as readonly string[]).includes(actor.role);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="heading-section text-2xl text-navy-900 sm:text-3xl">
          Jadwal Konsultasi &amp; Survei
        </h1>
        <p className="text-sm text-slate">
          Buka slot waktu layanan konsultasi atau survei properti untuk dipesan oleh klien secara
          langsung (1 pemesan per slot, waktu WITA).
        </p>
      </div>

      <AdminBookingManager slots={slots} defaultDateYmd={defaultDateYmd} canManage={canManage} />
    </div>
  );
}
