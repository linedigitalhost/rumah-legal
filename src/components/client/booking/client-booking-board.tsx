"use client";

import { CalendarCheck2, CalendarClock, CheckCircle2, MapPin, XCircle } from "lucide-react";
import { useState } from "react";

import {
  cancelClientBookingAction,
  createClientBookingAction,
} from "@/app/(client)/akun/booking/actions";
import {
  FieldShell,
  fieldInputClass,
  SaveButton,
  ServiceNotice,
} from "@/components/admin/services/service-fields";
import { usePreservedActionState } from "@/components/admin/use-preserved-action";
import { Button } from "@/components/ui/button";
import type { BookingKind, BookingStatus } from "@/generated/prisma/client";
import { bookingKindLabels, bookingStatusBadgeClasses, bookingStatusLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { BOOKING_LIMITS, formatWitaSlotRange } from "@/lib/validation/booking";
import { idleServiceForm } from "@/lib/validation/service";

export type ClientAvailableSlot = {
  id: string;
  kind: BookingKind;
  startAt: Date;
  endAt: Date;
  locationNote: string | null;
};

export type ClientBookingRow = {
  id: string;
  topic: string;
  notes: string | null;
  status: BookingStatus;
  cancelReason: string | null;
  cancelledAt: Date | null;
  slot: ClientAvailableSlot;
};

export function ClientBookingBoard({
  availableSlots,
  myBookings,
}: {
  availableSlots: ClientAvailableSlot[];
  myBookings: ClientBookingRow[];
}) {
  return (
    <div className="space-y-8">
      <section aria-labelledby="available-slots-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock aria-hidden className="size-5 text-gold-700" />
            <h2 id="available-slots-heading" className="text-lg font-medium text-navy-900">
              Slot Jadwal Tersedia
            </h2>
          </div>
          <span className="text-xs text-slate">Seluruh jam dalam WITA (Asia/Makassar)</span>
        </div>

        {availableSlots.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line bg-white p-6 text-sm text-slate">
            Belum ada slot konsultasi atau survei properti yang tersedia saat ini. Silakan periksa
            kembali nanti atau hubungi tim kami melalui halaman kontak.
          </div>
        ) : (
          <div className="space-y-4">
            {availableSlots.map((slot) => (
              <AvailableSlotCard key={slot.id} slot={slot} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="my-bookings-heading" className="space-y-4">
        <div className="flex items-center gap-2">
          <CalendarCheck2 aria-hidden className="size-5 text-gold-700" />
          <h2 id="my-bookings-heading" className="text-lg font-medium text-navy-900">
            Jadwal Saya
          </h2>
        </div>

        {myBookings.length === 0 ? (
          <div className="rounded-lg border border-line bg-white p-6 text-sm text-slate">
            Anda belum memiliki riwayat pemesanan jadwal.
          </div>
        ) : (
          <div className="space-y-4">
            {myBookings.map((booking) => (
              <MyBookingCard key={booking.id} booking={booking} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function AvailableSlotCard({ slot }: { slot: ClientAvailableSlot }) {
  const [expanded, setExpanded] = useState(false);
  const [state, action, onSubmit, pending] = usePreservedActionState(
    createClientBookingAction.bind(null, slot.id),
    idleServiceForm,
  );
  const err = state.errors ?? {};
  const v = state.values ?? {};

  return (
    <article className="space-y-4 rounded-lg border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-navy-900">
              {formatWitaSlotRange(slot.startAt, slot.endAt)}
            </span>
            <span className="rounded border border-line bg-ivory px-2 py-0.5 text-xs font-medium text-navy-900">
              {bookingKindLabels[slot.kind]}
            </span>
          </div>
          {slot.locationNote && (
            <p className="flex items-center gap-1.5 text-xs text-slate">
              <MapPin aria-hidden className="size-3.5 shrink-0" />
              <span>{slot.locationNote}</span>
            </p>
          )}
        </div>

        <Button
          type="button"
          variant={expanded ? "outline-navy" : "default"}
          size="sm"
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? "Tutup Form" : "Pesan Slot Ini"}
        </Button>
      </div>

      <ServiceNotice state={state} />

      {expanded && (
        <form
          key={state.savedAt ?? `book-${slot.id}`}
          action={action}
          onSubmit={onSubmit}
          noValidate
          className="space-y-3 border-t border-line pt-4"
        >
          <FieldShell
            id={`topic-${slot.id}`}
            label="Topik Konsultasi / Tujuan Survei"
            required
            error={err.topic}
          >
            <input
              id={`topic-${slot.id}`}
              name="topic"
              type="text"
              required
              maxLength={BOOKING_LIMITS.topicMax}
              defaultValue={v.topic ?? ""}
              placeholder="Misal: Konsultasi legalitas PT / Survei ruko Kayutangi"
              aria-invalid={Boolean(err.topic)}
              className={fieldInputClass}
            />
          </FieldShell>

          <FieldShell id={`notes-${slot.id}`} label="Catatan Tambahan (Opsional)" error={err.notes}>
            <textarea
              id={`notes-${slot.id}`}
              name="notes"
              rows={2}
              maxLength={BOOKING_LIMITS.notesMax}
              defaultValue={v.notes ?? ""}
              placeholder="Pertanyaan ringkas atau preferensi pertemuan (daring/tatap muka)."
              aria-invalid={Boolean(err.notes)}
              className={fieldInputClass}
            />
          </FieldShell>

          <div className="flex justify-end">
            <SaveButton pending={pending}>Konfirmasi Booking</SaveButton>
          </div>
        </form>
      )}
    </article>
  );
}

function MyBookingCard({ booking }: { booking: ClientBookingRow }) {
  const [showCancel, setShowCancel] = useState(false);
  const [cancelState, cancelAction, onCancelSubmit, cancelPending] = usePreservedActionState(
    cancelClientBookingAction.bind(null, booking.id),
    idleServiceForm,
  );
  const err = cancelState.errors ?? {};
  const v = cancelState.values ?? {};

  return (
    <article className="space-y-3 rounded-lg border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-navy-900">
              {formatWitaSlotRange(booking.slot.startAt, booking.slot.endAt)}
            </span>
            <span className="rounded border border-line bg-ivory px-2 py-0.5 text-xs font-medium text-navy-900">
              {bookingKindLabels[booking.slot.kind]}
            </span>
            <span
              className={cn(
                "rounded px-2 py-0.5 text-xs font-medium",
                bookingStatusBadgeClasses[booking.status],
              )}
            >
              {bookingStatusLabels[booking.status]}
            </span>
          </div>

          <p className="text-sm font-medium text-charcoal">{booking.topic}</p>
          {booking.slot.locationNote && (
            <p className="flex items-center gap-1.5 text-xs text-slate">
              <MapPin aria-hidden className="size-3.5 shrink-0" />
              <span>{booking.slot.locationNote}</span>
            </p>
          )}
          {booking.notes && <p className="text-xs text-slate">Catatan: {booking.notes}</p>}
          {booking.status === "CANCELLED" && booking.cancelReason && (
            <p className="text-xs text-danger">Alasan pembatalan: {booking.cancelReason}</p>
          )}
        </div>

        {booking.status === "CONFIRMED" && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowCancel((p) => !p)}
            className="border-danger/40 text-danger hover:bg-danger-soft"
          >
            <XCircle aria-hidden className="size-3.5" />
            {showCancel ? "Tutup" : "Batalkan Booking"}
          </Button>
        )}
      </div>

      {booking.status === "CONFIRMED" && !showCancel && (
        <div className="flex items-center gap-2 rounded-md border border-success/30 bg-success-soft px-3.5 py-2 text-xs text-success-text">
          <CheckCircle2 aria-hidden className="size-4 shrink-0 text-success" />
          <span>Jadwal terkonfirmasi. Anda dapat membatalkan bila berhalangan hadir.</span>
        </div>
      )}

      <ServiceNotice state={cancelState} />

      {booking.status === "CONFIRMED" && showCancel && (
        <form
          key={cancelState.savedAt ?? `client-cancel-${booking.id}`}
          action={cancelAction}
          onSubmit={onCancelSubmit}
          noValidate
          className="space-y-3 border-t border-line pt-3"
        >
          <FieldShell
            id={`client-cancel-${booking.id}`}
            label="Alasan Pembatalan"
            required
            error={err.reason}
          >
            <input
              id={`client-cancel-${booking.id}`}
              name="reason"
              type="text"
              required
              maxLength={BOOKING_LIMITS.cancelReasonMax}
              defaultValue={v.reason ?? ""}
              placeholder="Misal: Jadwal bentrok, akan menjadwalkan ulang."
              aria-invalid={Boolean(err.reason)}
              className={fieldInputClass}
            />
          </FieldShell>
          <div className="flex justify-end">
            <Button type="submit" variant="destructive" size="sm" disabled={cancelPending}>
              Konfirmasi Batalkan
            </Button>
          </div>
        </form>
      )}
    </article>
  );
}
