import { NextResponse, type NextRequest } from "next/server";

import { clientIp } from "@/server/rate-limit";
import { processDuitkuCallback } from "@/server/services/duitku.service";

// Duitku mengirim callback sebagai application/x-www-form-urlencoded dan mengulang bila bukan 200.
export async function POST(req: NextRequest) {
  let body: Record<string, string>;
  try {
    body = Object.fromEntries(new URLSearchParams(await req.text()));
  } catch {
    return NextResponse.json({ ok: false, error: "Format callback tidak valid." }, { status: 400 });
  }

  try {
    const result = await processDuitkuCallback(body, clientIp(req.headers));
    return NextResponse.json(result.body, {
      status: result.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[api/webhooks/duitku] gagal memproses notifikasi:", error);
    return NextResponse.json({ ok: false, error: "Terjadi gangguan internal." }, { status: 500 });
  }
}
