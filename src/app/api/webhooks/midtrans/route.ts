import { NextResponse, type NextRequest } from "next/server";

import { clientIp } from "@/server/rate-limit";
import { processMidtransWebhook } from "@/server/services/midtrans.service";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format JSON webhook tidak valid." },
      { status: 400 },
    );
  }

  try {
    const result = await processMidtransWebhook(body, clientIp(req.headers));
    return NextResponse.json(result.body, {
      status: result.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[api/webhooks/midtrans] gagal memproses notifikasi:", error);
    return NextResponse.json({ ok: false, error: "Terjadi gangguan internal." }, { status: 500 });
  }
}
