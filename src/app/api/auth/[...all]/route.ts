import { connection } from "next/server";

import { getAuth } from "@/server/auth";

// Satu-satunya endpoint Better Auth yang dibuka lewat HTTP: tautan setel sandi di email.
// Semua aksi lain (masuk, daftar, 2FA, keluar) lewat server action, yang memvalidasi input,
// membatasi percobaan, dan mencatat ActivityLog. Jangan buka endpoint lain tanpa ketiganya.
const RESET_LINK = /^\/api\/auth\/reset-password\/[^/]+$/;

export async function GET(request: Request) {
  await connection();
  if (!RESET_LINK.test(new URL(request.url).pathname)) {
    return new Response("Not found", { status: 404 });
  }
  return getAuth().handler(request);
}
