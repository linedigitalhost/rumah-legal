import "server-only";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";

import { clientIp, rateLimit } from "@/server/rate-limit";

const MINUTE = 60_000;

/** Rate limit server action per IP dan (opsional) per subjek, mis. email. */
export async function allowAttempt(
  scope: string,
  {
    perIp,
    perSubject,
    subject,
    minutes,
  }: { perIp: number; perSubject?: number; subject?: string; minutes: number },
): Promise<boolean> {
  const ip = clientIp(await headers());
  const window = minutes * MINUTE;
  if (!rateLimit(`${scope}:ip:${ip}`, perIp, window)) return false;
  if (subject && perSubject) return rateLimit(`${scope}:subject:${subject}`, perSubject, window);
  return true;
}

export const TOO_MANY = "Terlalu banyak percobaan. Silakan coba lagi beberapa menit lagi.";
export const GENERIC_ERROR = "Terjadi gangguan di sisi kami. Silakan coba lagi.";

/** Kode error Better Auth, atau null bila bukan error API. */
export function authErrorCode(error: unknown): string | null {
  if (!isAPIError(error)) return null;
  return String(error.body?.code ?? error.status);
}
