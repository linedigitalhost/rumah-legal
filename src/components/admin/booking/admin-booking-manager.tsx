"use client";

import { CalendarClock, Lock, LockOpen, MapPin, Plus, UserCheck, XCircle } from "lucide-react";
import { useState, useTransition } from "react";

import {
  adminCancelBookingAction,
  createBookingSlotAction,
  toggleBookingSlotAction,
} from "@/app/(admin)/admin/booking/actions";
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

export type AdminBookingSlotRow = {
  id: string;
  kind: BookingKind;
  startAt: Date;
  endAt: Date;
  locationNote: string | null;
  isOpen: boolean;
  createdBy: { name: string };
  activeBooking: {
    id: string;
    topic: string;
    notes: string | null;
    status: BookingStatus;
    createdAt: Date;
    client: { id: string; name: string; email: string; phone: string | null };
  } | null;
};

export function AdminBookingManager({
  slots,
  defaultDateYmd,
  canManage,
}: {
  slots: AdminBookingSlotRow[];
  defaultDateYmd: string;
  canManage: boolean;
}) {
  return (
    <div className="space-y-8">
      {canManage && <CreateSlotForm defaultDateYmd={defaultDateYmd} />}

      <section aria-labelledby="slots-list-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="slots-list-heading" className="text-lg font-medium text-navy-900">
            Daftar Slot &amp; Pemesanan
          </h2>
          <span className="text-xs text-slate">
            Semua waktu ditampilkan dalam WITA (Asia/Makassar)
          </span>
        </div>

        {slots.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line bg-white p-6 text-sm text-slate">
            Belum ada slot konsultasi atau survei properti yang dibuka.
          </div>
        ) : (
          <div className="space-y-4">
            {slots.map((slot) => (
              <SlotCard key={slot.id} slot={slot} canManage={canManage} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function CreateSlotForm({ defaultDateYmd }: { defaultDateYmd: string }) {
  const [state, action, onSubmit, pending] = usePreservedActionState(
    createBookingSlotAction,
    idleServiceForm,
  );
  const err = state.errors ?? {};
  const v = state.values ?? {};

  return (
    <form
      key={state.savedAt ?? "create-slot"}
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="space-y-4 rounded-lg border border-line bg-white p-6"
    >
      <div className="flex items-center gap-2">
        <Plus aria-hidden className="size-4 text-gold-700" />
        <h2 className="text-lg font-medium text-navy-900">Buka Slot Jadwal Baru (WITA)</h2>
      </div>

      <ServiceNotice state={state} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <FieldShell id="slot-kind" label="Jenis Layanan" required error={err.kind}>
          <select
            id="slot-kind"
            name="kind"
            defaultValue={v.kind ?? "CONSULTATION"}
            className={fieldInputClass}
          >
            <option value="CONSULTATION">Konsultasi</option>
            <option value="PROPERTY_SURVEY">Survei Properti</option>
          </select>
        </FieldShell>

        <FieldShell id="slot-date" label="Tanggal (WITA)" required error={err.date}>
          <input
            id="slot-date"
            name="date"
            type="date"
            required
            defaultValue={v.date ?? defaultDateYmd}
            aria-invalid={Boolean(err.date)}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id="slot-start" label="Jam Mulai (WITA)" required error={err.startTime}>
          <input
            id="slot-start"
            name="startTime"
            type="time"
            required
            defaultValue={v.startTime ?? "10:00"}
            aria-invalid={Boolean(err.startTime)}
            className={fieldInputClass}
          />
        </FieldShell>

        <FieldShell id="slot-end" label="Jam Selesai (WITA)" required error={err.endTime}>
          <input
            id="slot-end"
            name="endTime"
            type="time"
            required
            defaultValue={v.endTime ?? "11:00"}
            aria-invalid={Boolean(err.endTime)}
            className={fieldInputClass}
          />
        </FieldShell>
      </div>

      <FieldShell
        id="slot-loc"
        label="Lokasi atau Tautan Pertemuan (Opsional)"
        hint="Misal: Kantor Banjarmasin / Google Meet / Lokasi properti di Banjarbaru."
        error={err.locationNote}
      >
        <input
          id="slot-loc"
          name="locationNote"
          type="text"
          maxLength={BOOKING_LIMITS.locationMax}
          defaultValue={v.locationNote ?? ""}
          placeholder="Kantor Jl. Adhyaksa Banjarmasin atau Daring (Video Call)"
          aria-invalid={Boolean(err.locationNote)}
          className={fieldInputClass}
        />
      </FieldShell>

      <div className="flex justify-end">
        <SaveButton pending={pending}>Buka Slot Jadwal</SaveButton>
      </div>
    </form>
  );
}

function SlotCard({ slot, canManage }: { slot: AdminBookingSlotRow; canManage: boolean }) {
  const [togglePending, startToggle] = useTransition();
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [showCancel, setShowCancel] = useState(false);

  const [cancelState, cancelAction, onCancelSubmit, cancelPending] = usePreservedActionState(
    adminCancelBookingAction.bind(null, slot.activeBooking?.id ?? ""),
    idleServiceForm,
  );

  function handleToggle() {
    setToggleError(null);
    startToggle(async () => {
      const res = await toggleBookingSlotAction(slot.id, !slot.isOpen);
      if (!res.ok) setToggleError(res.message ?? "Gagal mengubah status slot.");
    });
  }

  const booking = slot.activeBooking;
  const isBooked = Boolean(booking);

  return (
    <article className="space-y-3 rounded-lg border border-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900">
              <CalendarClock aria-hidden className="size-4 text-gold-700" />
              {formatWitaSlotRange(slot.startAt, slot.endAt)}
            </span>
            <span className="rounded border border-line bg-ivory px-2 py-0.5 text-xs font-medium text-navy-900">
              {bookingKindLabels[slot.kind]}
            </span>
            {isBooked ? (
              <span
                className={cn(
                  "rounded px-2 py-0.5 text-xs font-medium",
                  bookingStatusBadgeClasses.CONFIRMED,
                )}
              >
                Sudah Dipesan ({bookingStatusLabels.CONFIRMED})
              </span>
            ) : slot.isOpen ? (
              <span className="rounded bg-ivory px-2 py-0.5 text-xs font-medium text-gold-700">
                Terbuka
              </span>
            ) : (
              <span className="rounded bg-sand px-2 py-0.5 text-xs font-medium text-slate">
                Ditutup
              </span>
            )}
          </div>

          {slot.locationNote && (
            <p className="flex items-center gap-1.5 text-xs text-slate">
              <MapPin aria-hidden className="size-3.5 shrink-0" />
              <span>{slot.locationNote}</span>
            </p>
          )}
        </div>

        {canManage && !isBooked && (
          <Button
            type="button"
            variant="outline-navy"
            size="sm"
            disabled={togglePending}
            onClick={handleToggle}
          >
            {slot.isOpen ? (
              <>
                <Lock aria-hidden className="size-3.5" /> Tutup Slot
              </>
            ) : (
              <>
                <LockOpen aria-hidden className="size-3.5" /> Buka Kembali
              </>
            )}
          </Button>
        )}
      </div>

      {toggleError && (
        <p role="alert" className="text-xs text-danger">
          {toggleError}
        </p>
      )}

      {booking && (
        <div className="space-y-3 rounded-md border border-gold-300 bg-ivory/60 p-4 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 font-semibold text-navy-900">
                <UserCheck aria-hidden className="size-4 text-success" />
                {booking.client.name} ({booking.client.email}
                {booking.client.phone ? ` · ${booking.client.phone}` : ""})
              </p>
              <p className="text-charcoal">
                <span className="font-medium">Topik:</span> {booking.topic}
              </p>
              {booking.notes && <p className="text-slate">Catatan: {booking.notes}</p>}
            </div>

            {canManage && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowCancel((p) => !p)}
                className="border-danger/40 text-danger hover:bg-danger-soft"
              >
                <XCircle aria-hidden className="size-3.5" />
                {showCancel ? "Tutup Form" : "Batalkan Booking"}
              </Button>
            )}
          </div>

          <ServiceNotice state={cancelState} />

          {canManage && showCancel && (
            <form
              key={cancelState.savedAt ?? `cancel-booking-${booking.id}`}
              action={cancelAction}
              onSubmit={onCancelSubmit}
              noValidate
              className="space-y-3 border-t border-line pt-3"
            >
              <FieldShell
                id={`cancel-reason-${booking.id}`}
                label="Alasan Pembatalan"
                required
                error={cancelState.errors?.reason}
              >
                <input
                  id={`cancel-reason-${booking.id}`}
                  name="reason"
                  type="text"
                  required
                  maxLength={BOOKING_LIMITS.cancelReasonMax}
                  defaultValue={cancelState.values?.reason ?? ""}
                  placeholder="Misal: Jadwal konsultan digeser, silakan pilih slot baru."
                  aria-invalid={Boolean(cancelState.errors?.reason)}
                  className={fieldInputClass}
                />
              </FieldShell>
              <div className="flex justify-end">
                <Button type="submit" variant="destructive" size="sm" disabled={cancelPending}>
                  Konfirmasi Batalkan Booking
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </article>
  );
}
