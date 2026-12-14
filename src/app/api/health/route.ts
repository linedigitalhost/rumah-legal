import { connection } from "next/server";

import { db } from "@/server/db";

// Health check untuk Docker & pemantauan (ADR 0002).
// `connection()` memastikan pengecekan terjadi saat request, bukan di-prerender saat build.
export async function GET() {
  await connection();

  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json(
      { status: "ok", database: "ok", time: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    // Jangan bocorkan detail error (alamat DB, kredensial) ke publik.
    return Response.json(
      { status: "error", database: "unreachable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
