import { z } from "@/lib/zod";

export const BOOKING_LIMITS = {
  locationMax: 200,
  topicMin: 3,
  topicMax: 120,
  notesMax: 400,
  cancelReasonMin: 5,
  cancelReasonMax: 240,
  maxSlotDurationMinutes: 8 * 60,
  maxUpcomingPerClient: 3,
} as const;

const WITA_DATE_TIME = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

const WITA_TIME = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Makassar",
});

/**
 * Mengurai pasangan tanggal (`YYYY-MM-DD`) dan jam (`HH:MM`) dalam zona waktu WITA (`+08:00`)
 * secara deterministik tanpa bergantung pada zona waktu server atau browser.
 */
export function parseWitaDateTimeInput(dateYmd: string, timeHm: string): Date | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateYmd.trim());
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeHm.trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number.parseInt(dateMatch[1]!, 10);
  const month = Number.parseInt(dateMatch[2]!, 10);
  const day = Number.parseInt(dateMatch[3]!, 10);
  const hour = Number.parseInt(timeMatch[1]!, 10);
  const minute = Number.parseInt(timeMatch[2]!, 10);

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  // Verifikasi tanggal kalender valid (mis. tolak 2026-02-30).
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  const iso = `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}T${timeMatch[1]}:${timeMatch[2]}:00+08:00`;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatWitaSlotRange(startAt: Date, endAt: Date): string {
  const dateLabel = WITA_DATE_TIME.format(startAt);
  const startLabel = WITA_TIME.format(startAt);
  const endLabel = WITA_TIME.format(endAt);
  return `${dateLabel} · ${startLabel}–${endLabel} WITA`;
}

export const bookingSlotFormSchema = z
  .object({
    kind: z.enum(["CONSULTATION", "PROPERTY_SURVEY"], {
      error: "Pilih jenis jadwal yang valid.",
    }),
    date: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal slot wajib diisi (format YYYY-MM-DD)."),
    startTime: z
      .string()
      .trim()
      .regex(/^\d{2}:\d{2}$/, "Jam mulai wajib diisi (format HH:MM)."),
    endTime: z
      .string()
      .trim()
      .regex(/^\d{2}:\d{2}$/, "Jam selesai wajib diisi (format HH:MM)."),
    locationNote: z
      .string()
      .trim()
      .max(
        BOOKING_LIMITS.locationMax,
        `Lokasi/tautan maksimal ${BOOKING_LIMITS.locationMax} karakter.`,
      )
      .transform((v) => (v === "" ? null : v)),
  })
  .superRefine((val, ctx) => {
    const startAt = parseWitaDateTimeInput(val.date, val.startTime);
    const endAt = parseWitaDateTimeInput(val.date, val.endTime);

    if (!startAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["startTime"],
        message: "Tanggal atau jam mulai WITA tidak valid.",
      });
      return;
    }
    if (!endAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTime"],
        message: "Jam selesai WITA tidak valid.",
      });
      return;
    }

    const diffMinutes = (endAt.getTime() - startAt.getTime()) / 60_000;
    if (diffMinutes <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTime"],
        message: "Jam selesai harus lebih akhir daripada jam mulai.",
      });
    } else if (diffMinutes > BOOKING_LIMITS.maxSlotDurationMinutes) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTime"],
        message: "Durasi satu slot maksimal 8 jam.",
      });
    }
  })
  .transform((val) => {
    const startAt = parseWitaDateTimeInput(val.date, val.startTime)!;
    const endAt = parseWitaDateTimeInput(val.date, val.endTime)!;
    return {
      kind: val.kind,
      startAt,
      endAt,
      locationNote: val.locationNote,
    };
  });

export const createBookingSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(BOOKING_LIMITS.topicMin, `Topik minimal ${BOOKING_LIMITS.topicMin} karakter.`)
    .max(BOOKING_LIMITS.topicMax, `Topik maksimal ${BOOKING_LIMITS.topicMax} karakter.`),
  notes: z
    .string()
    .trim()
    .max(BOOKING_LIMITS.notesMax, `Catatan maksimal ${BOOKING_LIMITS.notesMax} karakter.`)
    .transform((v) => (v === "" ? null : v)),
});

export const cancelBookingSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(
      BOOKING_LIMITS.cancelReasonMin,
      `Alasan pembatalan minimal ${BOOKING_LIMITS.cancelReasonMin} karakter.`,
    )
    .max(
      BOOKING_LIMITS.cancelReasonMax,
      `Alasan pembatalan maksimal ${BOOKING_LIMITS.cancelReasonMax} karakter.`,
    ),
});
