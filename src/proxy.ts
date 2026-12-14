import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

// Pengalihan cepat bila belum ada cookie sesi. INI BUKAN pemeriksaan keamanan:
// sesi dan peran tetap diverifikasi di server (src/server/auth/session.ts).
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  const nextParams = new URLSearchParams(request.nextUrl.search);
  nextParams.delete("_rsc");
  const nextQuery = nextParams.toString();
  const nextPath = `${request.nextUrl.pathname}${nextQuery ? `?${nextQuery}` : ""}`;
  const url = request.nextUrl.clone();
  url.pathname = "/masuk";
  url.search = `?next=${encodeURIComponent(nextPath)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin/:path*", "/akun/:path*"],
};
