import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { toWitaDateInput } from "@/lib/invoice";
import type { AppRole } from "@/lib/roles";
import { BOOKING_LIMITS } from "@/lib/validation/booking";
import { isValidRecordId } from "@/lib/validation/id";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db";
import { notifyBookingEvent } from "@/server/services/booking-notify";
import { requireOrderActor } from "@/server/services/order.service";

export const BOOKING_MANAGERS: readonly AppRole[] = ["ADMIN", "SUPER_ADMIN"];
export const BOOKING_VIEWERS: readonly AppRole[] = ["ADMIN", "DIRECTOR", "SUPER_ADMIN"];

export class BookingServiceError extends Error {
  constructor(
    public readonly code: "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "INVALID_INPUT",
    message: string,
    public readonly field?: string,
  ) {
    super(message);
  }
}

function assertId(id: string, message: string) {
  if (!isValidRecordId(id)) {
    throw new BookingServiceError("NOT_FOUND", message);
  }
}

export async function listBookingSlotsAdmin() {
  await requireRole(BOOKING_VIEWERS, "/admin/booking");

  const slots = await db.bookingSlot.findMany({
    orderBy: [{ startAt: "desc" }],
    take: 80,
    select: {
      id: true,
      kind: true,
      startAt: true,
      endAt: true,
      locationNote: true,
      isOpen: true,
      createdAt: true,
      createdBy: { select: { name: true } },
      bookings: {
        where: { status: "CONFIRMED" },
        take: 1,
        select: {
          id: true,
          topic: true,
          notes: true,
          status: true,
          createdAt: true,
          client: { select: { id: true, name: true, email: true, phone: true } },
        },
      },
    },
  });

  return {
    defaultDateYmd: toWitaDateInput(new Date(Date.now() + 24 * 60 * 60 * 1000)),
    slots: slots.map((slot) => ({
      ...slot,
      activeBooking: slot.bookings[0] ?? null,
    })),
  };
}

export async function createBookingSlot(
  input: {
    kind: "CONSULTATION" | "PROPERTY_SURVEY";
    startAt: Date;
    endAt: Date;
    locationNote: string | null;
  },
  ipAddress: string | null = null,
) {
  const actor = await requireRole(BOOKING_MANAGERS, "/admin/booking");

  if (input.startAt.getTime() < Date.now() - 5 * 60_000) {
    throw new BookingServiceError(
      "INVALID_INPUT",
      "Waktu mulai slot tidak boleh berada di masa lalu.",
      "startTime",
    );
  }

  return db.$transaction(async (tx) => {
    const slot = await tx.bookingSlot.create({
      data: {
        kind: input.kind,
        startAt: input.startAt,
        endAt: input.endAt,
        locationNote: input.locationNote,
        isOpen: true,
        createdById: actor.id,
      },
      select: { id: true, kind: true, startAt: true, endAt: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "booking_slot.create",
        entityType: "BookingSlot",
        entityId: slot.id,
        ipAddress,
        metadata: {
          kind: slot.kind,
          startAt: slot.startAt.toISOString(),
          endAt: slot.endAt.toISOString(),
        },
      },
    });

    return slot;
  });
}

export async function toggleBookingSlotOpen(
  slotId: string,
  isOpen: boolean,
  ipAddress: string | null = null,
) {
  const actor = await requireRole(BOOKING_MANAGERS, "/admin/booking");
  assertId(slotId, "Slot jadwal tidak ditemukan.");

  return db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string; isOpen: boolean }[]>`
      SELECT "id", "isOpen" FROM "BookingSlot" WHERE "id" = ${slotId} FOR UPDATE
    `;
    const slot = locked[0];
    if (!slot) {
      throw new BookingServiceError("NOT_FOUND", "Slot jadwal tidak ditemukan.");
    }

    const updated = await tx.bookingSlot.update({
      where: { id: slotId },
      data: { isOpen },
      select: { id: true, isOpen: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "booking_slot.toggle",
        entityType: "BookingSlot",
        entityId: slotId,
        ipAddress,
        metadata: { isOpen },
      },
    });

    return updated;
  });
}

export async function listClientBookingBoard() {
  const actor = await requireOrderActor();
  if (actor.role !== "CLIENT") {
    throw new BookingServiceError("FORBIDDEN", "Halaman booking klien khusus untuk akun klien.");
  }

  const now = new Date();
  const [availableSlots, myBookings] = await Promise.all([
    db.bookingSlot.findMany({
      where: {
        isOpen: true,
        startAt: { gt: now },
        bookings: { none: { status: "CONFIRMED" } },
      },
      orderBy: [{ startAt: "asc" }],
      take: 40,
      select: {
        id: true,
        kind: true,
        startAt: true,
        endAt: true,
        locationNote: true,
      },
    }),
    db.booking.findMany({
      where: { clientId: actor.id },
      orderBy: [{ createdAt: "desc" }],
      take: 40,
      select: {
        id: true,
        topic: true,
        notes: true,
        status: true,
        cancelReason: true,
        cancelledAt: true,
        createdAt: true,
        slot: {
          select: {
            id: true,
            kind: true,
            startAt: true,
            endAt: true,
            locationNote: true,
          },
        },
      },
    }),
  ]);

  return {
    availableSlots,
    myBookings: myBookings.map((booking) => ({
      ...booking,
      canCancel: booking.status === "CONFIRMED" && booking.slot.startAt > now,
    })),
  };
}

/**
 * Memesan slot jadwal oleh klien pemilik akun.
 * Satu slot = satu pemesan aktif, dijaga ganda melalui lock `FOR UPDATE` pada `BookingSlot`
 * DAN constraint unik database `Booking.activeSlotId` (`@unique`).
 */
export async function bookConsultationSlot(
  slotId: string,
  input: { topic: string; notes: string | null },
  ipAddress: string | null = null,
) {
  const actor = await requireOrderActor();
  if (actor.role !== "CLIENT") {
    throw new BookingServiceError(
      "FORBIDDEN",
      "Pemesanan jadwal hanya dapat dilakukan dari akun klien.",
    );
  }
  assertId(slotId, "Slot jadwal tidak ditemukan.");

  const now = new Date();
  let created: { id: string; slotId: string };

  try {
    created = await db.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        { id: string; isOpen: boolean; startAt: Date; kind: string }[]
      >`
        SELECT "id", "isOpen", "startAt", "kind"
        FROM "BookingSlot"
        WHERE "id" = ${slotId}
        FOR UPDATE
      `;
      const slot = locked[0];
      if (!slot) {
        throw new BookingServiceError("NOT_FOUND", "Slot jadwal tidak ditemukan.");
      }
      if (!slot.isOpen) {
        throw new BookingServiceError("CONFLICT", "Slot jadwal ini sedang ditutup oleh admin.");
      }
      if (slot.startAt <= now) {
        throw new BookingServiceError(
          "CONFLICT",
          "Waktu slot jadwal ini sudah terlewat. Silakan pilih jadwal lain.",
        );
      }

      // Kunci baris klien agar dua permintaan bersamaan tidak melewati batas.
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${actor.id} FOR UPDATE`;
      const upcoming = await tx.booking.count({
        where: { clientId: actor.id, status: "CONFIRMED", slot: { startAt: { gt: now } } },
      });
      if (upcoming >= BOOKING_LIMITS.maxUpcomingPerClient) {
        throw new BookingServiceError(
          "CONFLICT",
          `Maksimal ${BOOKING_LIMITS.maxUpcomingPerClient} jadwal mendatang per akun. Batalkan salah satu untuk memesan yang lain.`,
        );
      }

      const active = await tx.booking.findUnique({
        where: { activeSlotId: slotId },
        select: { id: true },
      });
      if (active) {
        throw new BookingServiceError(
          "CONFLICT",
          "Slot ini baru saja dipesan oleh klien lain. Silakan pilih jadwal lain.",
        );
      }

      const booking = await tx.booking.create({
        data: {
          slotId,
          activeSlotId: slotId,
          clientId: actor.id,
          topic: input.topic,
          notes: input.notes,
          status: "CONFIRMED",
        },
        select: { id: true, slotId: true },
      });

      await tx.activityLog.create({
        data: {
          actorId: actor.id,
          action: "booking.create",
          entityType: "Booking",
          entityId: booking.id,
          ipAddress,
          metadata: { slotId, kind: slot.kind },
        },
      });

      return booking;
    });
  } catch (error) {
    if (error instanceof BookingServiceError) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new BookingServiceError(
        "CONFLICT",
        "Slot ini baru saja dipesan oleh klien lain. Silakan pilih jadwal lain.",
      );
    }
    throw error;
  }

  void notifyBookingEvent({ bookingId: created.id, event: "CREATED" });
  return created;
}

/**
 * Membatalkan booking terkonfirmasi dan mengosongkan `activeSlotId` sehingga slot terbuka lagi.
 * Klien hanya boleh membatalkan booking miliknya sendiri; ADMIN/SUPER_ADMIN boleh membatalkan booking mana saja.
 */
export async function cancelBooking(
  bookingId: string,
  reason: string,
  ipAddress: string | null = null,
) {
  const actor = await requireOrderActor();
  const isAdmin = actor.role === "ADMIN" || actor.role === "SUPER_ADMIN";
  const isClient = actor.role === "CLIENT";

  if (!isAdmin && !isClient) {
    throw new BookingServiceError("FORBIDDEN", "Peran Anda tidak diizinkan membatalkan booking.");
  }
  assertId(bookingId, "Booking tidak ditemukan.");

  const now = new Date();
  const updated = await db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<
      { id: string; clientId: string; status: string; slotId: string }[]
    >`
      SELECT "id", "clientId", "status", "slotId"
      FROM "Booking"
      WHERE "id" = ${bookingId}
      FOR UPDATE
    `;
    const booking = locked[0];
    if (!booking) {
      throw new BookingServiceError("NOT_FOUND", "Booking tidak ditemukan.");
    }
    if (isClient && booking.clientId !== actor.id) {
      throw new BookingServiceError("NOT_FOUND", "Booking tidak ditemukan.");
    }
    if (booking.status !== "CONFIRMED") {
      throw new BookingServiceError("CONFLICT", "Booking ini sudah berstatus dibatalkan.");
    }

    if (isClient) {
      const slot = await tx.bookingSlot.findUniqueOrThrow({
        where: { id: booking.slotId },
        select: { startAt: true },
      });
      if (slot.startAt <= now) {
        throw new BookingServiceError(
          "CONFLICT",
          "Jadwal yang sudah dimulai tidak dapat dibatalkan.",
        );
      }
    }

    const saved = await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: "CANCELLED",
        activeSlotId: null,
        cancelReason: reason,
        cancelledAt: now,
      },
      select: { id: true, slotId: true },
    });

    await tx.activityLog.create({
      data: {
        actorId: actor.id,
        action: "booking.cancel",
        entityType: "Booking",
        entityId: bookingId,
        ipAddress,
        metadata: {
          slotId: saved.slotId,
          cancelledBy: isAdmin ? "admin" : "client",
          reason,
        },
      },
    });

    return saved;
  });

  void notifyBookingEvent({
    bookingId: updated.id,
    event: isAdmin ? "CANCELLED_BY_ADMIN" : "CANCELLED_BY_CLIENT",
    reason,
  });

  return updated;
}
