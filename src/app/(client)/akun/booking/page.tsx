import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ClientBookingBoard } from "@/components/client/booking/client-booking-board";
import { Button } from "@/components/ui/button";
import { isStaffRole } from "@/lib/roles";
import { requireUser } from "@/server/auth/session";
import { listClientBookingBoard } from "@/server/services/booking.service";

export const metadata: Metadata = { title: "Booking Jadwal" };

export default function ClientBookingPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate">Memuat jadwal tersedia…</p>}>
      <ClientBookingContent />
    </Suspense>
  );
}

async function ClientBookingContent() {
  const user = await requireUser("/akun/booking");
  if (isStaffRole(user.role)) {
    return (
      <div className="space-y-4 rounded-lg border border-line bg-white p-6 md:p-8">
        <h1 className="heading-section text-2xl text-navy-900">Portal Klien</h1>
        <p className="text-sm text-slate">
          Akun internal mengelola jadwal melalui dashboard admin, bukan portal klien.
        </p>
        <Button asChild size="cta">
          <Link href="/admin/booking">Buka Jadwal Admin</Link>
        </Button>
      </div>
    );
  }

  const board = await listClientBookingBoard();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="heading-section text-2xl text-navy-900 sm:text-3xl">
          Booking Konsultasi &amp; Survei
        </h1>
        <p className="text-sm text-slate">
          Pilih slot jadwal yang tersedia (zona waktu WITA) untuk konsultasi layanan atau survei
          properti bersama tim kami.
        </p>
      </div>

      <ClientBookingBoard availableSlots={board.availableSlots} myBookings={board.myBookings} />
    </div>
  );
}
